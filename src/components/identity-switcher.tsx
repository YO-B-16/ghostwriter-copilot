"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Loader2, Users } from "lucide-react";

export function IdentitySwitcher({
  identities,
  activeId,
}: {
  identities: Array<{ id: string; name: string; company: string | null }>;
  activeId: string;
}) {
  const router = useRouter();
  const [pending, setPending] = useState(false);

  async function onChange(id: string) {
    if (!id || id === activeId) return;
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

  if (identities.length === 0) return null;

  return (
    <div className="flex items-center gap-2 rounded-full border border-line bg-panel-2 px-2 py-1">
      {pending ? (
        <Loader2 className="size-3.5 animate-spin text-muted" />
      ) : (
        <Users className="size-3.5 text-muted" />
      )}
      <select
        value={activeId}
        onChange={(event) => void onChange(event.target.value)}
        className="max-w-[220px] bg-transparent text-[11px] text-ink outline-none"
        aria-label="Active identity"
      >
        {identities.map((identity) => (
          <option key={identity.id} value={identity.id}>
            {identity.name}
            {identity.company ? ` · ${identity.company}` : ""}
          </option>
        ))}
      </select>
    </div>
  );
}
