"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, Check, Loader2, Send } from "lucide-react";
import type { CompletenessReport } from "@/lib/profiles/completeness";
import { cn } from "@/lib/utils";

export type ChatMessageView = {
  id: string;
  role: "user" | "assistant";
  content: string;
};

type ToolEvent = {
  name: string;
  ok: boolean;
  label: string;
  detail?: string;
  artifact?: {
    kind: "posts";
    runId: string;
    brief: { angle: string; claim: string; cta: string };
    variants: Array<{
      variant: number;
      revision: number;
      content: string;
      gates: Array<{
        gate: string;
        verdict: "pass" | "warn" | "fail";
        score: number | null;
        issues: string[];
      }>;
    }>;
  };
};

type ChatThreadProps = {
  sessionId: string;
  mode: "interview" | "create";
  profileType: string | null;
  initialMessages: ChatMessageView[];
  initialCompleteness: CompletenessReport | null;
  initialStatus: "active" | "completed" | "abandoned";
};

export function ChatThread({
  sessionId,
  mode,
  profileType,
  initialMessages,
  initialCompleteness,
  initialStatus,
}: ChatThreadProps) {
  const [messages, setMessages] = useState<ChatMessageView[]>(initialMessages);
  const [input, setInput] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [completeness, setCompleteness] = useState(initialCompleteness);
  const [toolEvents, setToolEvents] = useState<ToolEvent[]>([]);
  const [status, setStatus] = useState(initialStatus);
  const [finishing, setFinishing] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, pending]);

  async function send() {
    const content = input.trim();
    if (!content || pending) return;

    setInput("");
    setPending(true);
    setError(null);
    setToolEvents([]);
    setMessages((previous) => [
      ...previous,
      { id: `local-${Date.now()}`, role: "user", content },
    ]);

    try {
      const response = await fetch(`/api/chat/sessions/${sessionId}/messages`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ content }),
      });
      const payload = (await response.json().catch(() => null)) as {
        text?: string;
        toolEvents?: ToolEvent[];
        completeness?: CompletenessReport | null;
        error?: string;
      } | null;

      if (!response.ok || !payload?.text) {
        setError(payload?.error ?? "The turn failed.");
        return;
      }

      setMessages((previous) => [
        ...previous,
        { id: `assistant-${Date.now()}`, role: "assistant", content: payload.text! },
      ]);
      setToolEvents(payload.toolEvents ?? []);
      if (payload.completeness) setCompleteness(payload.completeness);
    } catch {
      setError("Network error. Try again.");
    } finally {
      setPending(false);
    }
  }

  async function finish() {
    if (finishing || status !== "active") return;
    setFinishing(true);
    setError(null);

    try {
      const response = await fetch(`/api/chat/sessions/${sessionId}/finish`, {
        method: "POST",
      });
      const payload = (await response.json().catch(() => null)) as {
        text?: string;
        toolEvents?: ToolEvent[];
        completeness?: CompletenessReport | null;
        error?: string;
      } | null;

      if (!response.ok || !payload?.text) {
        setError(payload?.error ?? "Could not build the profile.");
        return;
      }

      setMessages((previous) => [
        ...previous,
        { id: `assistant-${Date.now()}`, role: "assistant", content: payload.text! },
      ]);
      setToolEvents(payload.toolEvents ?? []);
      if (payload.completeness) setCompleteness(payload.completeness);
      setStatus("completed");
    } catch {
      setError("Network error while building the profile.");
    } finally {
      setFinishing(false);
    }
  }

  function onKeyDown(event: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      void send();
    }
  }

  return (
    <div className="grid gap-6 xl:grid-cols-[1fr_300px]">
      <div className="flex min-h-[60vh] flex-col rounded-lg border border-line bg-panel">
        <div className="flex-1 space-y-4 overflow-y-auto px-5 py-5">
          {messages.length === 0 ? (
            <p className="text-sm text-muted">
              {mode === "interview"
                ? "The interviewer will start with a question about the profile."
                : "Ask for a post from one of your sources."}
            </p>
          ) : null}

          {messages.map((message) => (
            <div
              key={message.id}
              className={cn(
                "flex",
                message.role === "user" ? "justify-end" : "justify-start",
              )}
            >
              <div
                className={cn(
                  "max-w-[85%] whitespace-pre-wrap rounded-lg px-4 py-3 text-sm leading-relaxed",
                  message.role === "user"
                    ? "bg-accent-soft text-ink"
                    : "border border-line bg-panel-2 text-ink",
                )}
              >
                {message.content}
              </div>
            </div>
          ))}

          {pending ? (
            <div className="flex items-center gap-2 text-xs text-muted">
              <Loader2 className="size-3.5 animate-spin" />
              {mode === "interview" ? "Interviewing…" : "Working…"}
            </div>
          ) : null}

          {toolEvents.length > 0 ? (
            <div className="flex flex-wrap gap-1.5">
              {toolEvents.map((event, index) => (
                <span
                  key={`${event.name}-${index}`}
                  className={cn(
                    "rounded-full border px-2 py-0.5 text-[11px]",
                    event.ok
                      ? "border-ok/30 bg-ok/10 text-ok"
                      : "border-bad/30 bg-bad/10 text-bad",
                  )}
                >
                  {event.label}
                </span>
              ))}
            </div>
          ) : null}

          {toolEvents
            .filter((event) => event.artifact)
            .map((event, index) => (
              <div
                key={`artifact-${index}`}
                className="rounded-lg border border-line bg-panel-2 p-4"
              >
                <p className="text-[11px] uppercase tracking-wider text-muted">
                  Generated posts · run {event.artifact!.runId.slice(0, 8)}
                </p>
                <p className="mt-1 text-xs text-muted">
                  {event.artifact!.brief.angle}
                </p>
                <div className="mt-3 space-y-4">
                  {event.artifact!.variants.map((variant) => (
                    <div key={variant.variant}>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-medium">
                          Variant {variant.variant}
                          {variant.revision > 0 ? ` · revision ${variant.revision}` : ""}
                        </span>
                        {variant.gates.map((gate) => (
                          <span
                            key={gate.gate}
                            className={cn(
                              "rounded-full border px-2 py-0.5 text-[10px]",
                              gate.verdict === "pass"
                                ? "border-ok/30 bg-ok/10 text-ok"
                                : gate.verdict === "warn"
                                  ? "border-warn/30 bg-warn/10 text-warn"
                                  : "border-bad/30 bg-bad/10 text-bad",
                            )}
                          >
                            {gate.gate.replaceAll("_", " ")}
                            {gate.score !== null ? ` ${gate.score.toFixed(2)}` : ""}
                          </span>
                        ))}
                      </div>
                      <div className="mt-2 whitespace-pre-wrap text-sm leading-relaxed">
                        {variant.content}
                      </div>
                      {variant.gates.some((gate) => gate.issues.length > 0) ? (
                        <ul className="mt-2 space-y-1 text-[11px] text-muted">
                          {variant.gates.flatMap((gate) =>
                            gate.issues.map((issue) => (
                              <li key={`${gate.gate}-${issue}`}>
                                {gate.gate.replaceAll("_", " ")}: {issue}
                              </li>
                            )),
                          )}
                        </ul>
                      ) : null}
                    </div>
                  ))}
                </div>
              </div>
            ))}

          {error ? (
            <p className="rounded-md border border-bad/40 bg-bad/10 px-3 py-2 text-sm text-bad">
              {error}
            </p>
          ) : null}

          <div ref={bottomRef} />
        </div>

        <div className="border-t border-line p-4">
          {mode === "interview" && status === "active" ? (
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-md border border-line bg-panel-2 px-3 py-2">
              <p className="text-[11px] text-muted">
                You can stop at any point. The profile is built from what you
                have already shared.
              </p>
              <button
                type="button"
                onClick={() => void finish()}
                disabled={finishing}
                className="inline-flex items-center gap-1.5 rounded-md border border-accent/40 px-2.5 py-1.5 text-[11px] text-accent transition-colors hover:bg-accent-soft disabled:opacity-50"
              >
                {finishing ? (
                  <Loader2 className="size-3.5 animate-spin" />
                ) : (
                  <Check className="size-3.5" />
                )}
                {finishing ? "Building…" : "I've said enough — build the profile"}
              </button>
            </div>
          ) : null}

          {status === "completed" ? (
            <div className="mb-3 rounded-md border border-ok/40 bg-ok/10 px-3 py-2 text-xs text-ok">
              Interview finalised. The profile is saved; open it to review and
              activate it.
            </div>
          ) : null}

          <textarea
            value={input}
            onChange={(event) => setInput(event.target.value)}
            onKeyDown={onKeyDown}
            rows={2}
            placeholder={
              status === "completed"
                ? "This interview is complete."
                : mode === "interview"
                  ? "Answer with a specific example…"
                  : "Ask for a post, or answer the copilot's question…"
            }
            disabled={status !== "active"}
            className="w-full resize-none rounded-md border border-line bg-panel-2 px-3 py-2 text-sm outline-none focus:border-accent/60 disabled:opacity-60"
          />
          <div className="mt-2 flex items-center justify-between">
            <p className="text-[11px] text-muted">
              Enter to send · Shift+Enter for a new line
            </p>
            <button
              type="button"
              onClick={() => void send()}
              disabled={pending || status !== "active" || input.trim().length === 0}
              className="inline-flex items-center gap-2 rounded-md bg-accent px-3 py-2 text-sm font-medium text-[#0b0d11] transition-opacity hover:opacity-90 disabled:opacity-50"
            >
              {pending ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <Send className="size-4" />
              )}
              Send
            </button>
          </div>
        </div>
      </div>

      <div className="space-y-4">
        {mode === "interview" && completeness ? (
          <div className="rounded-lg border border-line bg-panel p-5">
            <div className="flex items-center justify-between text-xs text-muted">
              <span>Profile coverage</span>
              <span className="font-mono">{completeness.percent}%</span>
            </div>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-panel-2">
              <div
                className="h-full rounded-full bg-accent transition-all"
                style={{ width: `${completeness.percent}%` }}
              />
            </div>
            <p className="mt-3 text-[11px] text-muted">
              {completeness.missing.length} section
              {completeness.missing.length === 1 ? "" : "s"} left. Activation
              requires 80%.
            </p>
            <ul className="mt-3 space-y-1 text-xs text-muted">
              {completeness.missing.slice(0, 8).map((section) => (
                <li key={section}>{section.replaceAll("_", " ")}</li>
              ))}
            </ul>
            {profileType ? (
              <Link
                href={`/profiles/${profileType}`}
                className="mt-4 inline-flex items-center gap-1.5 text-xs text-accent hover:underline"
              >
                Open profile
                <ArrowRight className="size-3.5" />
              </Link>
            ) : null}
          </div>
        ) : null}

        <div className="rounded-lg border border-line bg-panel p-5">
          <h2 className="text-sm font-semibold">
            {mode === "interview" ? "How this works" : "What the copilot can do"}
          </h2>
          <ul className="mt-3 space-y-2 text-[11px] leading-relaxed text-muted">
            {mode === "interview" ? (
              <>
                <li>One question at a time, grounded in a specific example.</li>
                <li>Each answer is merged into the profile section it belongs to.</li>
                <li>Nothing is invented: unknowns become open questions.</li>
                <li>At 80% coverage, it reads the profile back for corrections.</li>
              </>
            ) : (
              <>
                <li>Lists your sources and their atom counts.</li>
                <li>Asks for purpose and channel, then runs the pipeline.</li>
                <li>Returns the brief, the posts and every gate verdict.</li>
                <li>It never rewrites a post by hand.</li>
              </>
            )}
          </ul>
        </div>
      </div>
    </div>
  );
}
