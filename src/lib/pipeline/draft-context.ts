import { eq } from "drizzle-orm";
import { getDb } from "@/db/client";
import {
  briefs,
  drafts,
  sources,
  type Atom,
  type Brief,
  type Draft,
  type Source,
} from "@/db/schema";
import { listAtomsForSource } from "@/lib/atoms/extract";
import { getActiveIdentityId } from "@/lib/identity/service";
import { loadProfilesWithUsage, type ProfileMap } from "./brief";
import type { SelectedAtom } from "./select";
import type { GateContext } from "./gates";

export type DraftContext = {
  draft: Draft;
  brief: Brief;
  source: Source | null;
  atoms: Atom[];
  selected: SelectedAtom[];
  profiles: ProfileMap;
};

export async function loadDraftContext(draftId: string): Promise<DraftContext> {
  const db = getDb();

  const [draft] = await db
    .select()
    .from(drafts)
    .where(eq(drafts.id, draftId))
    .limit(1);
  if (!draft) throw new Error("Draft not found.");

  const [brief] = await db
    .select()
    .from(briefs)
    .where(eq(briefs.id, draft.briefId))
    .limit(1);
  if (!brief) throw new Error("Brief not found.");

  const source = brief.sourceId
    ? ((
        await db
          .select()
          .from(sources)
          .where(eq(sources.id, brief.sourceId))
          .limit(1)
      )[0] ?? null)
    : null;

  const identityId = await getActiveIdentityId();
  if (source && source.identityId !== identityId) {
    throw new Error("Draft not found.");
  }

  const atoms = brief.sourceId ? await listAtomsForSource(brief.sourceId) : [];
  const { profiles } = await loadProfilesWithUsage();

  // Keep the revision prompt small: cited atoms first, then a small fallback.
  const referenced = new Set<string>([
    ...brief.atomIds,
    ...draft.claims.flatMap((claim) => claim.atomIds),
  ]);
  const cited = atoms.filter((atom) => referenced.has(atom.id));
  const chosen = cited.length > 0 ? cited : atoms.slice(0, 8);

  return {
    draft,
    brief,
    source,
    atoms,
    selected: chosen.map((atom) => ({ atom, score: 0, reasons: [] })),
    profiles,
  };
}

export function toGateContext(context: DraftContext): GateContext {
  return {
    brief: context.brief,
    draft: context.draft,
    profiles: context.profiles,
    atoms: context.atoms,
    sourceText: context.source?.rawText ?? "",
  };
}
