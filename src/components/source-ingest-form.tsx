"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ClipboardPaste, Link2, Loader2, Video } from "lucide-react";
import { cn } from "@/lib/utils";

type Mode = "paste" | "url" | "youtube";

const MODES: Array<{ id: Mode; label: string; icon: React.ReactNode }> = [
  { id: "paste", label: "Paste text", icon: <ClipboardPaste className="size-4" /> },
  { id: "url", label: "Article URL", icon: <Link2 className="size-4" /> },
  { id: "youtube", label: "YouTube", icon: <Video className="size-4" /> },
];

export function SourceIngestForm() {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("paste");
  const [text, setText] = useState("");
  const [url, setUrl] = useState("");
  const [title, setTitle] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setPending(true);
    setError(null);
    setNotice(null);

    try {
      const response = await fetch("/api/sources", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          mode,
          text: mode === "paste" ? text : undefined,
          url: mode !== "paste" ? url : undefined,
          title: title.trim() || undefined,
        }),
      });

      const payload = (await response.json().catch(() => null)) as {
        error?: string;
        duplicate?: boolean;
        source?: { id: string };
      } | null;

      if (!response.ok) {
        setError(payload?.error ?? "Ingestion failed.");
        return;
      }

      if (!payload?.source?.id) {
        setError("The server did not return a source.");
        return;
      }

      if (payload.duplicate) {
        setNotice("This source already exists. Opening the stored copy.");
      }

      setText("");
      setUrl("");
      setTitle("");
      router.push(`/sources/${payload.source.id}`);
    } catch {
      setError("Network error while ingesting.");
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {MODES.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => {
              setMode(item.id);
              setError(null);
            }}
            className={cn(
              "inline-flex items-center gap-2 rounded-md border px-3 py-2 text-sm transition-colors",
              mode === item.id
                ? "border-accent/50 bg-accent-soft text-accent"
                : "border-line text-muted hover:bg-panel-2 hover:text-ink",
            )}
          >
            {item.icon}
            {item.label}
          </button>
        ))}
      </div>

      {mode === "paste" ? (
        <textarea
          value={text}
          onChange={(event) => setText(event.target.value)}
          placeholder="Paste an article, newsletter, or transcript. Minimum 100 characters."
          className="h-40 w-full resize-y rounded-md border border-line bg-panel-2 p-3 text-sm outline-none focus:border-accent/60"
        />
      ) : (
        <input
          value={url}
          onChange={(event) => setUrl(event.target.value)}
          placeholder={
            mode === "youtube"
              ? "https://www.youtube.com/watch?v=… or the 11-character video ID"
              : "https://example.com/article"
          }
          className="h-11 w-full rounded-md border border-line bg-panel-2 px-3 text-sm outline-none focus:border-accent/60"
        />
      )}

      <input
        value={title}
        onChange={(event) => setTitle(event.target.value)}
        placeholder="Optional title override"
        className="h-11 w-full rounded-md border border-line bg-panel-2 px-3 text-sm outline-none focus:border-accent/60"
      />

      {error ? (
        <p className="rounded-md border border-bad/40 bg-bad/10 px-3 py-2 text-sm text-bad">
          {error}
        </p>
      ) : null}

      {notice ? (
        <p className="rounded-md border border-warn/40 bg-warn/10 px-3 py-2 text-sm text-warn">
          {notice}
        </p>
      ) : null}

      <div className="flex items-center justify-between gap-4">
        <p className="text-xs text-muted">
          URL extraction is best-effort. Paywalls and JavaScript-rendered pages
          fall back to paste.
        </p>
        <button
          type="submit"
          disabled={pending}
          className="inline-flex shrink-0 items-center gap-2 rounded-md bg-accent px-4 py-2 text-sm font-medium text-[#0b0d11] transition-opacity hover:opacity-90 disabled:opacity-60"
        >
          {pending ? <Loader2 className="size-4 animate-spin" /> : null}
          {pending ? "Ingesting" : "Add source"}
        </button>
      </div>
    </form>
  );
}
