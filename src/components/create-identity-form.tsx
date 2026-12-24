"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Loader2, Plus } from "lucide-react";
import { PERSONA_SUMMARIES } from "@/lib/personas/summaries";

export function CreateIdentityForm() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [company, setCompany] = useState("");
  const [from, setFrom] = useState("blank");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setPending(true);
    setError(null);

    try {
      const response = await fetch("/api/identities", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          name,
          company: company || undefined,
          from,
        }),
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok) {
        setError(payload?.error ?? "Could not create the identity.");
        return;
      }
      router.push("/");
      router.refresh();
    } catch {
      setError("Network error while creating the identity.");
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <label className="block">
        <span className="mb-1.5 block text-xs uppercase tracking-wider text-muted">
          Person or brand name
        </span>
        <input
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="e.g. Jordan Blake"
          required
          className="h-11 w-full rounded-md border border-line bg-panel-2 px-3 text-sm outline-none focus:border-accent/60"
        />
      </label>

      <label className="block">
        <span className="mb-1.5 block text-xs uppercase tracking-wider text-muted">
          Company
        </span>
        <input
          value={company}
          onChange={(event) => setCompany(event.target.value)}
          placeholder="e.g. Blake Advisory"
          className="h-11 w-full rounded-md border border-line bg-panel-2 px-3 text-sm outline-none focus:border-accent/60"
        />
      </label>

      <label className="block">
        <span className="mb-1.5 block text-xs uppercase tracking-wider text-muted">
          Starting point
        </span>
        <select
          value={from}
          onChange={(event) => setFrom(event.target.value)}
          className="h-11 w-full rounded-md border border-line bg-panel-2 px-3 text-sm outline-none focus:border-accent/60"
        >
          <option value="blank">
            Blank — build all five profiles with the interview copilot
          </option>
          {PERSONA_SUMMARIES.map((persona) => (
            <option key={persona.id} value={persona.id}>
              Copy from {persona.name} ({persona.company}) — {persona.description}
            </option>
          ))}
        </select>
      </label>

      {error ? (
        <p className="rounded-md border border-bad/40 bg-bad/10 px-3 py-2 text-sm text-bad">
          {error}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={pending || name.trim().length < 2}
        className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-accent px-3 py-2.5 text-sm font-medium text-[#0b0d11] hover:opacity-90 disabled:opacity-50"
      >
        {pending ? (
          <Loader2 className="size-4 animate-spin" />
        ) : (
          <Plus className="size-4" />
        )}
        Create identity
      </button>
    </form>
  );
}
