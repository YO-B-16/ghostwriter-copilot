"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Loader2 } from "lucide-react";

export function SwitchIdentityButton({ id }: { id: string }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);

  async function switchTo() {
    setPending(true);
    try {
      await fetch("/api/identities/active", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ id }),
      });
      router.push("/");
      router.refresh();
    } finally {
      setPending(false);
    }
  }

  return (
    <button
      type="button"
      onClick={() => void switchTo()}
      disabled={pending}
      className="inline-flex items-center gap-1.5 rounded-md border border-line px-2.5 py-1.5 text-xs text-muted hover:bg-panel-2 hover:text-ink disabled:opacity-50"
    >
      {pending ? <Loader2 className="size-3.5 animate-spin" /> : null}
      Use this identity
    </button>
  );
}
