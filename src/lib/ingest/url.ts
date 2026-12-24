import { assertPublicUrl } from "./ssrf";

export type ExtractedArticle = {
  title: string;
  author: string | null;
  text: string;
  siteName: string | null;
  publishedTime: string | null;
  confidence: number;
};

const MAX_BYTES = 3_000_000;
const TIMEOUT_MS = 15_000;
const MAX_REDIRECTS = 3;

async function safeFetch(url: URL): Promise<Response> {
  let current = url;

  for (let attempt = 0; attempt <= MAX_REDIRECTS; attempt += 1) {
    await assertPublicUrl(current.toString());

    const response = await fetch(current, {
      redirect: "manual",
      signal: AbortSignal.timeout(TIMEOUT_MS),
      headers: {
        "user-agent":
          "Mozilla/5.0 (compatible; GhostwriterCopilot/0.1; +https://github.com/YO-B-16/ghostwriter-copilot)",
        accept: "text/html,application/xhtml+xml,text/plain;q=0.9",
        "accept-language": "en,fr;q=0.8",
      },
    });

    if ([301, 302, 303, 307, 308].includes(response.status)) {
      const location = response.headers.get("location");
      if (!location) throw new Error("Redirect without a location header.");
      current = new URL(location, current);
      continue;
    }

    return response;
  }

  throw new Error("Too many redirects.");
}

export async function extractArticle(input: string): Promise<ExtractedArticle> {
  const url = await assertPublicUrl(input);
  const response = await safeFetch(url);

  if (!response.ok) {
    throw new Error(`The page returned HTTP ${response.status}. Try pasting the text instead.`);
  }

  const contentType = response.headers.get("content-type") ?? "";
  if (!/text\/html|text\/plain|application\/xhtml/i.test(contentType)) {
    throw new Error(`Unsupported content type: ${contentType || "unknown"}. Try pasting the text.`);
  }

  const buffer = await response.arrayBuffer();
  if (buffer.byteLength > MAX_BYTES) {
    throw new Error("The page is larger than 3 MB. Try pasting the relevant text.");
  }

  const html = new TextDecoder("utf-8").decode(buffer);
  const finalUrl = response.url || url.toString();

  if (/text\/plain/i.test(contentType)) {
    const text = html.trim();
    return {
      title: url.pathname.split("/").filter(Boolean).at(-1) ?? url.hostname,
      author: null,
      text,
      siteName: url.hostname,
      publishedTime: null,
      confidence: text.length > 1_500 ? 0.7 : 0.4,
    };
  }

  // Imported lazily so the route stays lean and jsdom is never bundled client-side.
  const { JSDOM } = await import("jsdom");
  const { Readability } = await import("@mozilla/readability");

  const dom = new JSDOM(html, { url: finalUrl });
  const document = dom.window.document;

  const publishedTime =
    document
      .querySelector('meta[property="article:published_time"]')
      ?.getAttribute("content") ??
    document.querySelector('meta[name="date"]')?.getAttribute("content") ??
    null;

  const siteName =
    document
      .querySelector('meta[property="og:site_name"]')
      ?.getAttribute("content") ?? null;

  const reader = new Readability(document);
  const article = reader.parse();

  if (!article || !article.textContent || article.textContent.trim().length < 400) {
    throw new Error(
      "Could not extract readable text (likely a paywall or a JavaScript-rendered page). Paste the text instead.",
    );
  }

  const text = article.textContent.trim();
  const confidence =
    text.length > 3_000 ? 0.95 : text.length > 1_500 ? 0.8 : 0.6;

  return {
    title: article.title?.trim() || siteName || url.hostname,
    author: article.byline?.trim() || null,
    text,
    siteName,
    publishedTime,
    confidence,
  };
}
