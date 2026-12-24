"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Loader2, MessageSquareWarning, X } from "lucide-react";

export function FeedbackButton() {
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (!open) return;
    textareaRef.current?.focus();
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  async function submit() {
    if (message.trim().length < 5) {
      setError("Describe the problem in a few words.");
      return;
    }

    setPending(true);
    setError(null);

    try {
      const response = await fetch("/api/feedback", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          message: message.trim(),
          context: {
            path: window.location.pathname,
            userAgent: navigator.userAgent,
            at: new Date().toISOString(),
          },
        }),
      });

      if (!response.ok) {
        const payload = (await response.json().catch(() => null)) as {
          error?: string;
        } | null;
        setError(payload?.error ?? "Could not send the report.");
        return;
      }

      setSent(true);
      setMessage("");
      setTimeout(() => {
        setOpen(false);
        setSent(false);
      }, 1200);
    } catch {
      setError("Network error. Try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-1.5 rounded-full border border-line px-3 py-1 text-[11px] text-muted transition-colors hover:border-accent/40 hover:text-ink"
      >
        <MessageSquareWarning className="size-3.5" />
        Report a problem
      </button>

      {open ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Report a problem"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setOpen(false);
          }}
        >
          <div className="w-full max-w-md rounded-lg border border-line bg-panel p-5 shadow-xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold">Report a problem</h2>
                <p className="mt-1 text-xs text-muted">
                  Stored with the current page and browser. If GitHub feedback is
                  configured, an issue is opened automatically.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-md p-1 text-muted hover:bg-panel-2 hover:text-ink"
                aria-label="Close"
              >
                <X className="size-4" />
              </button>
            </div>

            {sent ? (
              <p className="mt-5 flex items-center gap-2 rounded-md border border-ok/40 bg-ok/10 px-3 py-2 text-sm text-ok">
                <Check className="size-4" />
                Thanks — the report was stored.
              </p>
            ) : (
              <>
                <textarea
                  ref={textareaRef}
                  value={message}
                  onChange={(event) => setMessage(event.target.value)}
                  rows={4}
                  placeholder="What went wrong, and what did you expect?"
                  className="mt-4 w-full resize-y rounded-md border border-line bg-panel-2 px-3 py-2 text-sm outline-none focus:border-accent/60"
                />

                {error ? (
                  <p className="mt-2 text-xs text-bad">{error}</p>
                ) : null}

                <div className="mt-4 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    className="rounded-md border border-line px-3 py-2 text-sm text-muted hover:bg-panel-2 hover:text-ink"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => void submit()}
                    disabled={pending}
                    className="inline-flex items-center gap-2 rounded-md bg-accent px-3 py-2 text-sm font-medium text-[#0b0d11] hover:opacity-90 disabled:opacity-60"
                  >
                    {pending ? <Loader2 className="size-4 animate-spin" /> : null}
                    Send report
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      ) : null}
    </>
  );
}
