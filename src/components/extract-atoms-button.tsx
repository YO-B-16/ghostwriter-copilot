"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Loader2, Sparkles } from "lucide-react";

type ExtractionStats = {
  chunks: number;
  truncated: boolean;
  proposed: number;
  kept: number;
  skipped: number;
};

export function ExtractAtomsButton({
  sourceId,
  atomCount,
}: {
  sourceId: string;
  atomCount: number;
}) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [stats, setStats] = useState<ExtractionStats | null>(null);

  async function onClick() {
    setPending(true);
    setError(null);
    setStats(null);

    try {
      const response = await fetch(`/api/sources/${sourceId}/atoms`, {
        method: "POST",
      });
      const payload = (await response.json().catch(() => null)) as {
        error?: string;
        stats?: ExtractionStats;
      } | null;

      if (!response.ok) {
        setError(payload?.error ?? "Extraction failed.");
        return;
      }

      setStats(payload?.stats ?? null);
      router.refresh();
    } catch {
      setError("Network error while extracting.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="space-y-3">
      <button
        type="button"
        onClick={onClick}
        disabled={pending}
        className="inline-flex items-center gap-2 rounded-md bg-accent px-3 py-2 text-sm font-medium text-[#0b0d11] transition-opacity hover:opacity-90 disabled:opacity-60"
      >
        {pending ? (
          <Loader2 className="size-4 animate-spin" />
        ) : (
          <Sparkles className="size-4" />
        )}
        {atomCount > 0 ? "Re-extract atoms" : "Extract atoms"}
      </button>

      {error ? (
        <p className="rounded-md border border-bad/40 bg-bad/10 px-3 py-2 text-sm text-bad">
          {error}
        </p>
      ) : null}

      {stats ? (
        <p className="rounded-md border border-ok/40 bg-ok/10 px-3 py-2 text-xs text-ok">
          {stats.kept} atoms kept from {stats.proposed} proposed across{" "}
          {stats.chunks} chunk{stats.chunks === 1 ? "" : "s"}
          {stats.truncated ? " (source truncated)" : ""}.
        </p>
      ) : null}
    </div>
  );
}
