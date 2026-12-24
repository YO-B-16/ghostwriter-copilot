"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Loader2, MessageSquare, Sparkles } from "lucide-react";
import { PROFILE_LABELS, profileTypeSchema } from "@/lib/schemas/profiles";
import { cn } from "@/lib/utils";

export function NewSessionForm() {
  const router = useRouter();
  const [mode, setMode] = useState<"interview" | "create">("interview");
  const [profileType, setProfileType] = useState("personal_profile");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setPending(true);
    setError(null);

    try {
      const response = await fetch("/api/chat/sessions", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          mode,
          profileType: mode === "interview" ? profileType : undefined,
        }),
      });
      const payload = (await response.json().catch(() => null)) as {
        session?: { id: string };
        error?: string;
      } | null;

      if (!response.ok || !payload?.session?.id) {
        setError(payload?.error ?? "Could not create the session.");
        return;
      }

      router.push(`/chat/${payload.session.id}`);
    } catch {
      setError("Network error. Try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div className="grid gap-2 sm:grid-cols-2">
        <button
          type="button"
          onClick={() => setMode("interview")}
          className={cn(
            "rounded-md border p-3 text-left transition-colors",
            mode === "interview"
              ? "border-accent/50 bg-accent-soft"
              : "border-line hover:bg-panel-2",
          )}
        >
          <span className="flex items-center gap-2 text-sm font-medium">
            <MessageSquare className="size-4" />
            Interview
          </span>
          <span className="mt-1 block text-xs text-muted">
            Build one context profile from zero, question by question.
          </span>
        </button>

        <button
          type="button"
          onClick={() => setMode("create")}
          className={cn(
            "rounded-md border p-3 text-left transition-colors",
            mode === "create"
              ? "border-accent/50 bg-accent-soft"
              : "border-line hover:bg-panel-2",
          )}
        >
          <span className="flex items-center gap-2 text-sm font-medium">
            <Sparkles className="size-4" />
            Create
          </span>
          <span className="mt-1 block text-xs text-muted">
            Ask the copilot to generate a post from a source.
          </span>
        </button>
      </div>

      {mode === "interview" ? (
        <label className="block">
          <span className="mb-1.5 block text-xs uppercase tracking-wider text-muted">
            Profile to build
          </span>
          <select
            value={profileType}
            onChange={(event) => setProfileType(event.target.value)}
            className="h-11 w-full rounded-md border border-line bg-panel-2 px-3 text-sm outline-none focus:border-accent/60"
          >
            {profileTypeSchema.options.map((type) => (
              <option key={type} value={type}>
                {PROFILE_LABELS[type]}
              </option>
            ))}
          </select>
        </label>
      ) : null}

      {error ? (
        <p className="rounded-md border border-bad/40 bg-bad/10 px-3 py-2 text-sm text-bad">
          {error}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={pending}
        className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-accent px-3 py-2.5 text-sm font-medium text-[#0b0d11] transition-opacity hover:opacity-90 disabled:opacity-60"
      >
        {pending ? <Loader2 className="size-4 animate-spin" /> : null}
        {pending ? "Starting" : "Start session"}
      </button>
    </form>
  );
}
