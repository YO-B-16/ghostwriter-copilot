"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Loader2, Save, ShieldCheck } from "lucide-react";
import type { CompletenessReport } from "@/lib/profiles/completeness";

type ProfileEditorProps = {
  type: string;
  initialJson: Record<string, unknown>;
  status: string;
  completeness: CompletenessReport;
};

export function ProfileEditor({
  type,
  initialJson,
  status,
  completeness,
}: ProfileEditorProps) {
  const router = useRouter();
  const [text, setText] = useState(JSON.stringify(initialJson, null, 2));
  const [errors, setErrors] = useState<string[]>([]);
  const [message, setMessage] = useState<string | null>(null);
  const [pending, setPending] = useState<"save" | "activate" | null>(null);

  async function onSave() {
    setPending("save");
    setErrors([]);
    setMessage(null);

    let parsed: unknown;
    try {
      parsed = JSON.parse(text);
    } catch (error) {
      setErrors([
        `Invalid JSON: ${error instanceof Error ? error.message : "parse error"}`,
      ]);
      setPending(null);
      return;
    }

    try {
      const response = await fetch(`/api/profiles/${type}`, {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ json: parsed }),
      });
      const payload = (await response.json().catch(() => null)) as {
        error?: string;
        details?: string[];
        completeness?: CompletenessReport;
      } | null;

      if (!response.ok) {
        setErrors(payload?.details ?? [payload?.error ?? "Save failed."]);
        return;
      }

      setMessage(
        `Saved. Completeness ${payload?.completeness?.percent ?? 0}%.`,
      );
      router.refresh();
    } catch {
      setErrors(["Network error while saving."]);
    } finally {
      setPending(null);
    }
  }

  async function onActivate() {
    setPending("activate");
    setErrors([]);
    setMessage(null);

    try {
      const response = await fetch(`/api/profiles/${type}/activate`, {
        method: "POST",
      });
      const payload = (await response.json().catch(() => null)) as {
        error?: string;
        completeness?: CompletenessReport;
      } | null;

      if (!response.ok) {
        setErrors([
          payload?.error ?? "Activation failed.",
          ...(payload?.completeness
            ? [`Missing sections: ${payload.completeness.missing.join(", ")}`]
            : []),
        ]);
        return;
      }

      setMessage("Profile activated.");
      router.refresh();
    } catch {
      setErrors(["Network error while activating."]);
    } finally {
      setPending(null);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={onSave}
          disabled={pending !== null}
          className="inline-flex items-center gap-2 rounded-md bg-accent px-3 py-2 text-sm font-medium text-[#0b0d11] transition-opacity hover:opacity-90 disabled:opacity-60"
        >
          {pending === "save" ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <Save className="size-4" />
          )}
          Save version
        </button>

        <button
          type="button"
          onClick={onActivate}
          disabled={pending !== null || status === "active"}
          className="inline-flex items-center gap-2 rounded-md border border-line px-3 py-2 text-sm text-ink transition-colors hover:bg-panel-2 disabled:opacity-50"
        >
          {pending === "activate" ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <ShieldCheck className="size-4" />
          )}
          {status === "active" ? "Active" : "Activate"}
        </button>

        <span className="text-xs text-muted">
          {completeness.percent}% · {completeness.covered.length} sections
          covered
        </span>
      </div>

      {errors.length > 0 ? (
        <ul className="space-y-1 rounded-md border border-bad/40 bg-bad/10 px-3 py-2 text-sm text-bad">
          {errors.map((error) => (
            <li key={error}>{error}</li>
          ))}
        </ul>
      ) : null}

      {message ? (
        <p className="rounded-md border border-ok/40 bg-ok/10 px-3 py-2 text-sm text-ok">
          {message}
        </p>
      ) : null}

      <textarea
        value={text}
        onChange={(event) => setText(event.target.value)}
        spellCheck={false}
        className="h-[560px] w-full resize-y rounded-lg border border-line bg-panel p-4 font-mono text-xs leading-relaxed text-ink outline-none focus:border-accent/60"
        aria-label="Profile JSON"
      />

      <p className="text-xs text-muted">
        Every save creates an immutable version. Unknown fields are preserved.
        Empty values are treated as missing, never as invented.
      </p>
    </div>
  );
}
