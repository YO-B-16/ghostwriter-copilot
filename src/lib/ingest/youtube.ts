import { execFile } from "node:child_process";
import { mkdtemp, readdir, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";
import { parseVtt } from "./vtt";

const run = promisify(execFile);

const YOUTUBE_HOSTS = new Set([
  "youtube.com",
  "www.youtube.com",
  "m.youtube.com",
  "music.youtube.com",
  "youtu.be",
  "www.youtu.be",
]);

export type ExtractedVideo = {
  title: string;
  author: string | null;
  videoId: string;
  durationSeconds: number | null;
  text: string;
  confidence: number;
};

export function parseYouTubeId(input: string): string {
  if (/^[A-Za-z0-9_-]{11}$/.test(input)) return input;

  let url: URL;
  try {
    url = new URL(input);
  } catch {
    throw new Error("Not a valid YouTube URL or video ID.");
  }

  if (!YOUTUBE_HOSTS.has(url.hostname.toLowerCase())) {
    throw new Error("Only YouTube URLs are supported for this input mode.");
  }

  const fromQuery = url.searchParams.get("v");
  if (fromQuery && /^[A-Za-z0-9_-]{11}$/.test(fromQuery)) return fromQuery;

  const segment = url.pathname.split("/").filter(Boolean).at(-1) ?? "";
  if (/^[A-Za-z0-9_-]{11}$/.test(segment)) return segment;

  throw new Error("Could not find a video ID in that URL.");
}

/**
 * Reads caption tracks only. Audio is never downloaded or transcribed, which
 * keeps the operation fast, cheap and within the project's text-only scope.
 */
export async function extractYouTube(input: string): Promise<ExtractedVideo> {
  const videoId = parseYouTubeId(input);
  const canonical = `https://www.youtube.com/watch?v=${videoId}`;
  const dir = await mkdtemp(join(tmpdir(), "gw-yt-"));

  // One language at a time. Requesting several patterns at once makes yt-dlp
  // fetch every matching track, which is slow and frequently rate-limited.
  const languages = ["en", "fr"];
  let stdout = "";
  let captionFiles: string[] = [];
  let lastError = "No caption track was produced.";

  try {
    for (const language of languages) {
      try {
        const result = await run(
          "yt-dlp",
          [
            "--no-playlist",
            "--skip-download",
            "--write-subs",
            "--write-auto-subs",
            "--sub-langs",
            language,
            "--sub-format",
            "vtt",
            "--no-simulate",
            "--no-warnings",
            "--retries",
            "2",
            "--print",
            "%(id)s\t%(title)s\t%(uploader)s\t%(duration)s",
            "-o",
            join(dir, "%(id)s.%(ext)s"),
            canonical,
          ],
          { timeout: 90_000, maxBuffer: 10 * 1024 * 1024 },
        );

        const files = (await readdir(dir)).filter((name) =>
          name.endsWith(`.${language}.vtt`),
        );

        if (files.length > 0) {
          captionFiles = files;
          stdout = result.stdout;
          break;
        }

        lastError = "No caption file was produced for this language.";
      } catch (error) {
        if (isMissingBinary(error)) {
          throw new Error(
            "yt-dlp is not installed on this server. Paste the transcript instead.",
          );
        }

        const stderr = getStderr(error);

        if (/no subtitles|there are no subtitles/i.test(stderr)) {
          lastError = "This video has no caption track in English or French.";
          continue;
        }

        // A timeout or TLS reset is almost always YouTube throttling. Retrying
        // another language doubles the load and makes it worse.
        if (isTimeout(error) || /SSL|Connection closed|timed out|curl:/i.test(stderr)) {
          throw new Error(
            "YouTube did not respond in time (likely rate limiting). Try again in a few minutes, or paste the transcript.",
          );
        }

        throw new Error(
          `yt-dlp failed: ${stderr.slice(0, 300) || "unknown error"}. Paste the transcript instead.`,
        );
      }
    }

    if (captionFiles.length === 0) {
      throw new Error(`${lastError} Paste the transcript instead.`);
    }

    const contents = await Promise.all(
      captionFiles.map((name) => readFile(join(dir, name), "utf8")),
    );
    contents.sort((a, b) => b.length - a.length);

    const text = parseVtt(contents[0]);
    if (text.length < 400) {
      throw new Error("The caption track is too short to be useful.");
    }

    const meta = parseMetadata(stdout);

    return {
      title: meta.title || `YouTube video ${videoId}`,
      author: meta.author,
      videoId: meta.videoId || videoId,
      durationSeconds: meta.duration,
      text,
      confidence: 0.9,
    };
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

function parseMetadata(stdout: string): {
  videoId: string | null;
  title: string | null;
  author: string | null;
  duration: number | null;
} {
  const lines = stdout
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.includes("\t"));

  const line = lines.at(-1);
  if (!line) return { videoId: null, title: null, author: null, duration: null };

  const [videoId, title, author, duration] = line.split("\t");
  const parsedDuration = Number(duration);

  return {
    videoId: videoId || null,
    title: title || null,
    author: author || null,
    duration: Number.isFinite(parsedDuration) ? parsedDuration : null,
  };
}

function isTimeout(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    (("killed" in error && (error as { killed?: boolean }).killed === true) ||
      ("signal" in error && (error as { signal?: string }).signal === "SIGTERM"))
  );
}

function isMissingBinary(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: string }).code === "ENOENT"
  );
}

function getStderr(error: unknown): string {
  if (typeof error === "object" && error !== null && "stderr" in error) {
    const stderr = (error as { stderr?: string | Buffer }).stderr;
    return typeof stderr === "string" ? stderr : stderr?.toString() ?? "";
  }
  return "";
}
