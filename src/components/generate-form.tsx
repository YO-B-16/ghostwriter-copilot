"use client";

import Link from "next/link";
import { useState } from "react";
import { Check, Clipboard, Loader2, Sparkles, TriangleAlert, X } from "lucide-react";
import { cn } from "@/lib/utils";

type SourceOption = {
  id: string;
  title: string | null;
  kind: string;
  atoms: number;
};

type Gate = {
  gate: string;
  verdict: "pass" | "warn" | "fail";
  score?: number;
  issues: string[];
};

type DraftResult = {
  id: string;
  variant: number;
  content: string;
  claims: Array<{ text: string; atomIds: string[] }>;
  revision: number;
};

type VariantResult = {
  draft: DraftResult;
  gates: Gate[];
  revisedFrom: string | null;
};

type GenerateResponse = {
  runId: string;
  brief: {
    id: string;
    angle: string;
    coreClaim: string;
    cta: string;
    awarenessLevel: string;
    icpSegment: string;
  };
  results: VariantResult[];
  error?: string;
};

const PURPOSES = [
  { id: "attract", label: "Attract", hint: "Earn attention. No offer." },
  { id: "nurture", label: "Nurture", hint: "Build trust with proof." },
  { id: "convert", label: "Convert", hint: "Move to one action." },
] as const;

const CHANNELS = [
  { id: "linkedin", label: "LinkedIn" },
  { id: "x", label: "X" },
] as const;

export function GenerateForm({ sources }: { sources: SourceOption[] }) {
  const [sourceId, setSourceId] = useState(
    sources.find((source) => source.atoms > 0)?.id ?? sources[0]?.id ?? "",
  );
  const [purpose, setPurpose] = useState<(typeof PURPOSES)[number]["id"]>("attract");
  const [channel, setChannel] = useState<(typeof CHANNELS)[number]["id"]>("linkedin");
  const [variants, setVariants] = useState(3);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<GenerateResponse | null>(null);
  const [copied, setCopied] = useState<string | null>(null);

  const ready = sources.some((source) => source.atoms > 0);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!sourceId) return;

    setPending(true);
    setError(null);
    setResult(null);

    try {
      const response = await fetch("/api/generate", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ sourceId, purpose, channel, variants }),
      });
      const payload = (await response.json().catch(() => null)) as
        | GenerateResponse
        | null;

      if (!response.ok) {
        setError(payload?.error ?? "Generation failed.");
        return;
      }

      setResult(payload);
    } catch {
      setError("Network error while generating.");
    } finally {
      setPending(false);
    }
  }

  async function copy(id: string, content: string) {
    await navigator.clipboard.writeText(content);
    setCopied(id);
    setTimeout(() => setCopied(null), 1500);
  }

  return (
    <div className="space-y-6">
      <form onSubmit={onSubmit} className="rounded-lg border border-line bg-panel p-5">
        <div className="grid gap-5 lg:grid-cols-[1.2fr_1fr_1fr]">
          <label className="block">
            <span className="mb-1.5 block text-xs uppercase tracking-wider text-muted">
              Source
            </span>
            <select
              value={sourceId}
              onChange={(event) => setSourceId(event.target.value)}
              className="h-11 w-full rounded-md border border-line bg-panel-2 px-3 text-sm outline-none focus:border-accent/60"
            >
              {sources.length === 0 ? <option value="">No sources yet</option> : null}
              {sources.map((source) => (
                <option key={source.id} value={source.id} disabled={source.atoms === 0}>
                  {source.title ?? "Untitled"} ({source.atoms} atoms)
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="mb-1.5 block text-xs uppercase tracking-wider text-muted">
              Variants
            </span>
            <select
              value={variants}
              onChange={(event) => setVariants(Number(event.target.value))}
              className="h-11 w-full rounded-md border border-line bg-panel-2 px-3 text-sm outline-none focus:border-accent/60"
            >
              {[1, 2, 3, 4, 5].map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="mb-1.5 block text-xs uppercase tracking-wider text-muted">
              Channel
            </span>
            <div className="flex h-11 gap-2">
              {CHANNELS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setChannel(item.id)}
                  className={cn(
                    "flex-1 rounded-md border text-sm transition-colors",
                    channel === item.id
                      ? "border-accent/50 bg-accent-soft text-accent"
                      : "border-line text-muted hover:bg-panel-2 hover:text-ink",
                  )}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </label>
        </div>

        <div className="mt-5 grid gap-2 sm:grid-cols-3">
          {PURPOSES.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setPurpose(item.id)}
              className={cn(
                "rounded-md border p-3 text-left transition-colors",
                purpose === item.id
                  ? "border-accent/50 bg-accent-soft"
                  : "border-line hover:bg-panel-2",
              )}
            >
              <span className={cn("block text-sm font-medium", purpose === item.id && "text-accent")}>
                {item.label}
              </span>
              <span className="mt-0.5 block text-xs text-muted">{item.hint}</span>
            </button>
          ))}
        </div>

        {error ? (
          <p className="mt-4 rounded-md border border-bad/40 bg-bad/10 px-3 py-2 text-sm text-bad">
            {error}
          </p>
        ) : null}

        <div className="mt-5 flex items-center justify-between gap-4">
          <p className="text-xs text-muted">
            Brief → draft → grounding, voice, purpose, platform and claims gates.
          </p>
          <button
            type="submit"
            disabled={pending || !ready || !sourceId}
            className="inline-flex shrink-0 items-center gap-2 rounded-md bg-accent px-4 py-2 text-sm font-medium text-[#0b0d11] transition-opacity hover:opacity-90 disabled:opacity-50"
          >
            {pending ? <Loader2 className="size-4 animate-spin" /> : <Sparkles className="size-4" />}
            {pending ? "Generating" : "Generate"}
          </button>
        </div>
      </form>

      {result ? (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <p className="text-[11px] uppercase tracking-wider text-muted">
              Latest run
            </p>
            <Link
              href={`/runs/${result.runId}`}
              className="text-xs text-accent hover:underline"
            >
              Review, revise and approve posts
            </Link>
          </div>

          <div className="rounded-lg border border-line bg-panel p-4">
            <p className="text-[11px] uppercase tracking-wider text-muted">Brief</p>
            <p className="mt-2 text-sm">
              <span className="text-muted">Angle:</span> {result.brief.angle}
            </p>
            <p className="mt-1 text-sm">
              <span className="text-muted">Claim:</span> {result.brief.coreClaim}
            </p>
            <p className="mt-1 text-xs text-muted">
              {result.brief.awarenessLevel} · {result.brief.icpSegment} · CTA:{" "}
              {result.brief.cta}
            </p>
          </div>

          {result.results.map((item) => {
            const failing = item.gates.filter((gate) => gate.verdict === "fail");
            const warning = item.gates.filter((gate) => gate.verdict === "warn");

            return (
              <div
                key={item.draft.id}
                className="rounded-lg border border-line bg-panel p-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium">
                      Variant {item.draft.variant}
                    </span>
                    {item.draft.revision > 0 ? (
                      <span className="rounded-full border border-warn/40 bg-warn/10 px-2 py-0.5 text-[11px] text-warn">
                        revised
                      </span>
                    ) : null}
                    {failing.length === 0 && warning.length === 0 ? (
                      <span className="rounded-full border border-ok/40 bg-ok/10 px-2 py-0.5 text-[11px] text-ok">
                        all gates pass
                      </span>
                    ) : null}
                  </div>
                  <button
                    type="button"
                    onClick={() => copy(item.draft.id, item.draft.content)}
                    className="inline-flex items-center gap-1.5 rounded-md border border-line px-2 py-1 text-xs text-muted hover:bg-panel-2 hover:text-ink"
                  >
                    {copied === item.draft.id ? (
                      <Check className="size-3.5 text-ok" />
                    ) : (
                      <Clipboard className="size-3.5" />
                    )}
                    {copied === item.draft.id ? "Copied" : "Copy"}
                  </button>
                </div>

                <div className="mt-3 whitespace-pre-wrap text-sm leading-relaxed">
                  {item.draft.content}
                </div>

                <div className="mt-4 flex flex-wrap gap-2">
                  {item.gates.map((gate) => (
                    <span
                      key={gate.gate}
                      className={cn(
                        "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px]",
                        gate.verdict === "pass"
                          ? "border-ok/30 bg-ok/10 text-ok"
                          : gate.verdict === "warn"
                            ? "border-warn/30 bg-warn/10 text-warn"
                            : "border-bad/30 bg-bad/10 text-bad",
                      )}
                    >
                      {gate.verdict === "pass" ? (
                        <Check className="size-3" />
                      ) : gate.verdict === "warn" ? (
                        <TriangleAlert className="size-3" />
                      ) : (
                        <X className="size-3" />
                      )}
                      {gate.gate.replaceAll("_", " ")}
                      {typeof gate.score === "number"
                        ? ` ${gate.score.toFixed(2)}`
                        : ""}
                    </span>
                  ))}
                </div>

                {item.gates.some((gate) => gate.issues.length > 0) ? (
                  <ul className="mt-3 space-y-1 text-xs text-muted">
                    {item.gates.flatMap((gate) =>
                      gate.issues.map((issue, issueIndex) => (
                        <li key={`${gate.gate}-${issueIndex}`}>
                          <span className="text-ink">{gate.gate.replaceAll("_", " ")}:</span>{" "}
                          {issue}
                        </li>
                      )),
                    )}
                  </ul>
                ) : null}

                <p className="mt-3 text-[11px] text-muted">
                  {item.draft.claims.length} declared claim
                  {item.draft.claims.length === 1 ? "" : "s"} ·{" "}
                  {item.draft.claims.filter((claim) => claim.atomIds.length > 0).length}{" "}
                  grounded
                </p>
              </div>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
