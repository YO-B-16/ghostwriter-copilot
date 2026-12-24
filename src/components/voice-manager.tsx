"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  Check,
  Loader2,
  Sparkles,
  Trash2,
  Upload,
} from "lucide-react";

type Sample = {
  id: string;
  channel: string;
  content: string;
  sourceUrl: string | null;
};

type Analysis = {
  default_register?: string;
  sentence_length_distribution?: string;
  opening_moves?: string[];
  closing_moves?: string[];
  signature_phrases?: string[];
  banned_phrases?: string[];
  emoji_usage?: string;
  hashtag_usage?: string;
  confidence?: string;
  notes?: string;
};

export function VoiceManager({
  initialSamples,
  identityName,
}: {
  initialSamples: Sample[];
  identityName: string;
}) {
  const router = useRouter();
  const [samples, setSamples] = useState(initialSamples);
  const [text, setText] = useState("");
  const [channel, setChannel] = useState("linkedin");
  const [pending, setPending] = useState<"add" | "analyze" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<Analysis | null>(null);

  async function add() {
    const parts = text
      .split(/\n\s*---\s*\n/)
      .map((part) => part.trim())
      .filter((part) => part.length >= 20);

    if (parts.length === 0) {
      setError("Paste at least one post (20 characters minimum).");
      return;
    }

    setPending("add");
    setError(null);
    setMessage(null);

    try {
      const response = await fetch("/api/voice-samples", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          samples: parts.map((content) => ({ content, channel })),
        }),
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok) {
        setError(payload?.error ?? "Could not save the samples.");
        return;
      }
      setSamples((previous) => [...payload.samples, ...previous]);
      setText("");
      setMessage(
        `${payload.samples.length} sample${payload.samples.length === 1 ? "" : "s"} added.`,
      );
    } catch {
      setError("Network error while saving the samples.");
    } finally {
      setPending(null);
    }
  }

  async function remove(id: string) {
    setError(null);
    try {
      const response = await fetch(`/api/voice-samples/${id}`, {
        method: "DELETE",
      });
      if (!response.ok) {
        setError("Could not delete the sample.");
        return;
      }
      setSamples((previous) => previous.filter((sample) => sample.id !== id));
    } catch {
      setError("Network error while deleting.");
    }
  }

  async function analyze() {
    setPending("analyze");
    setError(null);
    setMessage(null);
    setAnalysis(null);

    try {
      const response = await fetch("/api/voice-samples/analyze", {
        method: "POST",
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok) {
        setError(payload?.error ?? "Analysis failed.");
        return;
      }
      setAnalysis(payload.analysis);
      setMessage(
        `Voice derived from ${payload.samples} samples. Updated: ${payload.profilesUpdated.join(", ")}.`,
      );
      router.refresh();
    } catch {
      setError("Network error while analysing.");
    } finally {
      setPending(null);
    }
  }

  return (
    <div className="grid gap-6 xl:grid-cols-[1fr_380px]">
      <div className="space-y-4">
        <div className="rounded-lg border border-line bg-panel p-5">
          <h2 className="text-sm font-semibold">
            Add real posts for {identityName}
          </h2>
          <p className="mt-1 text-xs text-muted">
            Paste the person&apos;s own published posts, separated by a line
            containing <code className="font-mono">---</code>. Only use content
            you own or have explicit permission to use. Three to twenty samples
            is the useful range.
          </p>

          <textarea
            value={text}
            onChange={(event) => setText(event.target.value)}
            rows={10}
            placeholder={"Post one…\n\n---\n\nPost two…\n\n---\n\nPost three…"}
            className="mt-4 w-full resize-y rounded-md border border-line bg-panel-2 p-3 text-sm outline-none focus:border-accent/60"
          />

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <select
              value={channel}
              onChange={(event) => setChannel(event.target.value)}
              className="h-9 rounded-md border border-line bg-panel-2 px-2 text-xs"
            >
              <option value="linkedin">LinkedIn</option>
              <option value="x">X</option>
              <option value="other">Other</option>
            </select>
            <button
              type="button"
              onClick={() => void add()}
              disabled={pending !== null}
              className="inline-flex items-center gap-2 rounded-md border border-line px-3 py-2 text-sm text-ink hover:bg-panel-2 disabled:opacity-50"
            >
              {pending === "add" ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <Upload className="size-4" />
              )}
              Add samples
            </button>
            <button
              type="button"
              onClick={() => void analyze()}
              disabled={pending !== null || samples.length < 3}
              className="ml-auto inline-flex items-center gap-2 rounded-md bg-accent px-3 py-2 text-sm font-medium text-[#0b0d11] hover:opacity-90 disabled:opacity-50"
            >
              {pending === "analyze" ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <Sparkles className="size-4" />
              )}
              Derive voice from samples
            </button>
          </div>

          {error ? (
            <p className="mt-3 rounded-md border border-bad/40 bg-bad/10 px-3 py-2 text-sm text-bad">
              {error}
            </p>
          ) : null}
          {message ? (
            <p className="mt-3 flex items-center gap-2 rounded-md border border-ok/40 bg-ok/10 px-3 py-2 text-sm text-ok">
              <Check className="size-4" />
              {message}
            </p>
          ) : null}
        </div>

        {analysis ? (
          <div className="rounded-lg border border-line bg-panel p-5">
            <h2 className="text-sm font-semibold">Derived voice</h2>
            <dl className="mt-3 space-y-2 text-sm">
              {[
                ["Register", analysis.default_register],
                ["Sentences", analysis.sentence_length_distribution],
                ["Openings", analysis.opening_moves?.join(" · ")],
                ["Closings", analysis.closing_moves?.join(" · ")],
                ["Signature phrases", analysis.signature_phrases?.join(" · ")],
                ["Banned phrases", analysis.banned_phrases?.join(" · ")],
                ["Emoji", analysis.emoji_usage],
                ["Hashtags", analysis.hashtag_usage],
                ["Confidence", analysis.confidence],
              ]
                .filter(([, value]) => value)
                .map(([label, value]) => (
                  <div key={label} className="flex gap-3">
                    <dt className="w-36 shrink-0 text-xs text-muted">{label}</dt>
                    <dd className="text-xs">{value}</dd>
                  </div>
                ))}
            </dl>
            {analysis.notes ? (
              <p className="mt-3 text-xs italic text-muted">{analysis.notes}</p>
            ) : null}
          </div>
        ) : null}

        <div className="space-y-2">
          <h2 className="text-sm font-semibold">
            Samples ({samples.length})
          </h2>
          {samples.length === 0 ? (
            <p className="text-sm text-muted">No samples yet.</p>
          ) : null}
          {samples.map((sample) => (
            <div
              key={sample.id}
              className="rounded-lg border border-line bg-panel p-4"
            >
              <div className="flex items-start justify-between gap-3">
                <span className="text-[11px] uppercase tracking-wider text-muted">
                  {sample.channel}
                </span>
                <button
                  type="button"
                  onClick={() => void remove(sample.id)}
                  className="text-muted hover:text-bad"
                  aria-label="Delete sample"
                >
                  <Trash2 className="size-3.5" />
                </button>
              </div>
              <p className="mt-2 whitespace-pre-wrap text-xs leading-relaxed text-muted">
                {sample.content.slice(0, 400)}
                {sample.content.length > 400 ? "…" : ""}
              </p>
            </div>
          ))}
        </div>
      </div>

      <div className="h-fit space-y-4">
        <div className="rounded-lg border border-line bg-panel p-5">
          <h2 className="text-sm font-semibold">Why this matters</h2>
          <ul className="mt-3 space-y-2 text-[11px] leading-relaxed text-muted">
            <li>
              The derived style card replaces self-description with observed
              patterns.
            </li>
            <li>
              Up to four samples are injected into every draft as voice
              exemplars.
            </li>
            <li>
              They are context, not templates: the model is told to match rhythm
              and vocabulary, never to reuse content.
            </li>
            <li>
              Only use posts you own or have permission to use. Samples are
              scoped to this identity.
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
}
