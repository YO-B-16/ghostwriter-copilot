"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Check, Clipboard, Loader2, RefreshCw, Sparkles, X } from "lucide-react";
import { cn } from "@/lib/utils";

type GateView = {
  gate: string;
  verdict: "pass" | "warn" | "fail";
  score: number | null;
  issues: string[];
};

type DraftView = {
  id: string;
  variant: number;
  revision: number;
  content: string;
  status: string;
  model: string;
};

const VERDICT_CLASS = {
  pass: "border-ok/30 bg-ok/10 text-ok",
  warn: "border-warn/30 bg-warn/10 text-warn",
  fail: "border-bad/30 bg-bad/10 text-bad",
} as const;

export function DraftReview({
  draft,
  gates,
  runId,
}: {
  draft: DraftView;
  gates: GateView[];
  runId?: string;
}) {
  const router = useRouter();
  const [current, setCurrent] = useState(draft);
  const [currentGates, setCurrentGates] = useState(gates);
  const [content, setContent] = useState(draft.content);
  const [status, setStatus] = useState(draft.status);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [pending, setPending] = useState<
    "save" | "revise" | "approve" | "unapprove" | null
  >(null);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const actionable = currentGates.flatMap((gate) =>
    gate.verdict === "pass" ? [] : gate.issues.map((issue) => ({ gate: gate.gate, issue })),
  );

  function applyResult(payload: { draft: DraftView; gates: GateView[] }, note: string) {
    setCurrent(payload.draft);
    setCurrentGates(payload.gates);
    setContent(payload.draft.content);
    setStatus(payload.draft.status);
    setSelected(new Set());
    setMessage(note);
    router.refresh();
  }

  async function saveEdit() {
    setPending("save");
    setError(null);
    setMessage(null);
    try {
      const response = await fetch(`/api/drafts/${current.id}`, {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ content }),
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok) {
        setError(payload?.error ?? "The edit could not be saved.");
        return;
      }
      applyResult(payload, "Edit saved as a new revision and re-checked.");
    } catch {
      setError("Network error while saving the edit.");
    } finally {
      setPending(null);
    }
  }

  async function revise() {
    setPending("revise");
    setError(null);
    setMessage(null);

    const issues =
      selected.size > 0
        ? [...selected]
        : actionable.map((item) => item.issue);

    if (issues.length === 0) {
      setError("No gate issues to revise. Re-check the post first.");
      setPending(null);
      return;
    }

    try {
      const response = await fetch(`/api/drafts/${current.id}/revise`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ issues, runId }),
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok) {
        setError(payload?.error ?? "The revision failed.");
        return;
      }
      applyResult(payload, "Revision created and re-checked.");
    } catch {
      setError("Network error while revising.");
    } finally {
      setPending(null);
    }
  }

  async function recheck() {
    setPending("save");
    setError(null);
    setMessage(null);
    try {
      const response = await fetch(`/api/drafts/${current.id}/regate`, {
        method: "POST",
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok) {
        setError(payload?.error ?? "The re-check failed.");
        return;
      }
      applyResult(payload, "Gates re-run on the current content.");
    } catch {
      setError("Network error while re-checking.");
    } finally {
      setPending(null);
    }
  }

  async function toggleApproval() {
    const approving = status !== "approved";
    setPending(approving ? "approve" : "unapprove");
    setError(null);
    setMessage(null);
    try {
      const response = await fetch(`/api/drafts/${current.id}/approve`, {
        method: approving ? "POST" : "DELETE",
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok) {
        setError(payload?.error ?? "Could not update approval.");
        return;
      }
      setStatus(payload.draft.status);
      setMessage(approving ? "Post approved." : "Approval removed.");
      router.refresh();
    } catch {
      setError("Network error while updating approval.");
    } finally {
      setPending(null);
    }
  }

  async function copy() {
    await navigator.clipboard.writeText(content);
    setMessage("Copied.");
  }

  return (
    <div className="rounded-lg border border-line bg-panel p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-sm font-semibold">
            Variant {current.variant}
            {current.revision > 0 ? ` · revision ${current.revision}` : ""}
          </h2>
          {status === "approved" ? (
            <span className="rounded-full border border-ok/40 bg-ok/10 px-2 py-0.5 text-[11px] text-ok">
              Approved
            </span>
          ) : null}
          {current.model === "manual_edit" ? (
            <span className="rounded-full border border-line px-2 py-0.5 text-[11px] text-muted">
              manual edit
            </span>
          ) : null}
        </div>
        <button
          type="button"
          onClick={() => void copy()}
          className="inline-flex items-center gap-1.5 rounded-md border border-line px-2 py-1 text-xs text-muted hover:bg-panel-2 hover:text-ink"
        >
          <Clipboard className="size-3.5" />
          Copy
        </button>
      </div>

      <div className="mt-3 flex flex-wrap gap-1.5">
        {currentGates.map((gate) => (
          <span
            key={gate.gate}
            className={cn(
              "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px]",
              VERDICT_CLASS[gate.verdict],
            )}
          >
            {gate.verdict === "pass" ? (
              <Check className="size-3" />
            ) : gate.verdict === "warn" ? (
              <span className="text-[9px]">!</span>
            ) : (
              <X className="size-3" />
            )}
            {gate.gate.replaceAll("_", " ")}
            {gate.score !== null ? ` ${gate.score.toFixed(2)}` : ""}
          </span>
        ))}
      </div>

      <textarea
        value={content}
        onChange={(event) => setContent(event.target.value)}
        rows={14}
        className="mt-3 w-full resize-y rounded-md border border-line bg-panel-2 p-3 text-sm leading-relaxed outline-none focus:border-accent/60"
      />

      {actionable.length > 0 ? (
        <div className="mt-3 rounded-md border border-line bg-panel-2/60 p-3">
          <div className="flex items-center justify-between">
            <p className="text-[11px] uppercase tracking-wider text-muted">
              Issues · select the ones to revise
            </p>
            <button
              type="button"
              onClick={() =>
                setSelected(new Set(actionable.map((item) => item.issue)))
              }
              className="text-[11px] text-accent hover:underline"
            >
              Select all
            </button>
          </div>
          <ul className="mt-2 space-y-1.5">
            {actionable.map((item, index) => (
              <li key={`${item.gate}-${index}`} className="flex items-start gap-2">
                <input
                  type="checkbox"
                  checked={selected.has(item.issue)}
                  onChange={(event) => {
                    const next = new Set(selected);
                    if (event.target.checked) next.add(item.issue);
                    else next.delete(item.issue);
                    setSelected(next);
                  }}
                  className="mt-1 accent-[var(--color-accent)]"
                />
                <span className="text-xs leading-relaxed text-muted">
                  <span className="text-ink">{item.gate.replaceAll("_", " ")}:</span>{" "}
                  {item.issue}
                </span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {error ? (
        <p className="mt-3 rounded-md border border-bad/40 bg-bad/10 px-3 py-2 text-sm text-bad">
          {error}
        </p>
      ) : null}
      {message ? (
        <p className="mt-3 rounded-md border border-ok/40 bg-ok/10 px-3 py-2 text-sm text-ok">
          {message}
        </p>
      ) : null}

      <div className="mt-4 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => void saveEdit()}
          disabled={pending !== null}
          className="inline-flex items-center gap-2 rounded-md border border-line px-3 py-2 text-sm text-ink hover:bg-panel-2 disabled:opacity-50"
        >
          {pending === "save" ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <RefreshCw className="size-4" />
          )}
          Save edit & re-check
        </button>

        <button
          type="button"
          onClick={() => void revise()}
          disabled={pending !== null || actionable.length === 0}
          className="inline-flex items-center gap-2 rounded-md border border-line px-3 py-2 text-sm text-ink hover:bg-panel-2 disabled:opacity-50"
        >
          {pending === "revise" ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <Sparkles className="size-4" />
          )}
          Revise selected
        </button>

        <button
          type="button"
          onClick={() => void recheck()}
          disabled={pending !== null}
          className="inline-flex items-center gap-2 rounded-md border border-line px-3 py-2 text-sm text-muted hover:bg-panel-2 hover:text-ink disabled:opacity-50"
        >
          Re-run gates
        </button>

        <button
          type="button"
          onClick={() => void toggleApproval()}
          disabled={pending !== null}
          className={cn(
            "ml-auto inline-flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition-opacity disabled:opacity-50",
            status === "approved"
              ? "border border-line text-muted hover:bg-panel-2 hover:text-ink"
              : "bg-accent text-[#0b0d11] hover:opacity-90",
          )}
        >
          {pending === "approve" || pending === "unapprove" ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <Check className="size-4" />
          )}
          {status === "approved" ? "Remove approval" : "Approve post"}
        </button>
      </div>

      <p className="mt-3 text-[11px] text-muted">
        Editing creates a new revision and clears the claim mapping, so grounding
        may warn until you revise or approve knowingly.
      </p>
    </div>
  );
}
