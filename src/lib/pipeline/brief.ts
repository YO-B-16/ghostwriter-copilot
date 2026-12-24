import { and, eq } from "drizzle-orm";
import { getActiveIdentityId } from "@/lib/identity/service";
import { z } from "zod";
import { getDb } from "@/db/client";
import { briefs, profiles, sources, type Brief, type Source } from "@/db/schema";
import { completeJson } from "@/lib/ai/provider";
import { recordLlmCall } from "@/lib/ai/ledger";
import { listAtomsForSource } from "@/lib/atoms/extract";
import { renderContext } from "@/lib/prompts/context";
import { CHANNEL_POLICIES } from "@/lib/policy/channels";
import {
  PURPOSE_POLICIES,
  type Channel,
  type Purpose,
} from "@/lib/policy/purposes";
import { awarenessLevelSchema } from "@/lib/schemas/brief";
import { selectAtoms, type SelectedAtom } from "./select";

export type ProfileMap = {
  business: Record<string, unknown>;
  brand: Record<string, unknown>;
  marketing: Record<string, unknown>;
  icp: Record<string, unknown>;
  personal: Record<string, unknown>;
};

const REQUIRED_PROFILES = [
  "business_context",
  "brand_voice",
  "marketing_strategy",
  "icp_profile",
  "personal_profile",
] as const;

const AWARENESS_BY_PURPOSE: Record<Purpose, string[]> = {
  attract: ["unaware", "problem_aware"],
  nurture: ["solution_aware", "product_aware"],
  convert: ["product_aware", "most_aware"],
};

const briefSchema = z.object({
  icpSegment: z.string().min(2).max(200),
  awarenessLevel: awarenessLevelSchema,
  angle: z.string().min(5).max(300),
  coreClaim: z.string().min(5).max(400),
  cta: z.string().min(2).max(200),
  toneNotes: z.string().max(500).default(""),
  proofAtomIds: z.array(z.string()).default([]),
});

export type ProfileUsage = {
  type: string;
  version: number;
  completeness: number;
  status: string;
};

export async function loadProfilesWithUsage(): Promise<{
  profiles: ProfileMap;
  usage: ProfileUsage[];
}> {
  const identityId = await getActiveIdentityId();
  const rows = await getDb()
    .select()
    .from(profiles)
    .where(eq(profiles.identityId, identityId));
  const byType = new Map(rows.map((row) => [row.type, row]));

  const missing = REQUIRED_PROFILES.filter((type) => !byType.has(type));
  if (missing.length > 0) {
    throw new Error(
      `Missing context profiles: ${missing.join(", ")}. Build them before generating.`,
    );
  }

  const inactive = REQUIRED_PROFILES.filter(
    (type) => byType.get(type)?.status !== "active",
  );
  if (inactive.length > 0) {
    throw new Error(`Profiles must be active: ${inactive.join(", ")}.`);
  }

  const usage: ProfileUsage[] = REQUIRED_PROFILES.map((type) => {
    const row = byType.get(type)!;
    return {
      type,
      version: row.version,
      completeness: row.completeness,
      status: row.status,
    };
  });

  return {
    profiles: {
      business: byType.get("business_context")!.json,
      brand: byType.get("brand_voice")!.json,
      marketing: byType.get("marketing_strategy")!.json,
      icp: byType.get("icp_profile")!.json,
      personal: byType.get("personal_profile")!.json,
    },
    usage,
  };
}

export async function loadProfiles(): Promise<ProfileMap> {
  return (await loadProfilesWithUsage()).profiles;
}

function renderAtoms(atoms: SelectedAtom[]): string {
  return atoms
    .map(({ atom }) => {
      const quote = atom.quote ? `\n  quote: "${atom.quote}"` : "";
      return `[${atom.id}] ${atom.type.toUpperCase()}\n  ${atom.text}${quote}\n  locator: ${atom.locator ?? "unknown"}`;
    })
    .join("\n\n");
}

export type BuildBriefInput = {
  sourceId: string;
  purpose: Purpose;
  channel: Channel;
  runId?: string;
};

export type BuildBriefResult = {
  brief: Brief;
  source: Source;
  profiles: ProfileMap;
  selected: SelectedAtom[];
};

export async function buildBrief(
  input: BuildBriefInput,
): Promise<BuildBriefResult> {
  const db = getDb();

  const identityId = await getActiveIdentityId();
  const [sourceRow] = await db
    .select()
    .from(sources)
    .where(
      and(
        eq(sources.id, input.sourceId),
        eq(sources.identityId, identityId),
      ),
    )
    .limit(1);

  if (!sourceRow) throw new Error("Source not found.");

  const atoms = await listAtomsForSource(input.sourceId);
  if (atoms.length === 0) {
    throw new Error("This source has no atoms yet. Extract atoms first.");
  }

  const { profiles: profileMap, usage: profilesUsed } =
    await loadProfilesWithUsage();
  const selected = selectAtoms(atoms, input.purpose, profileMap.icp, 8);
  const policy = PURPOSE_POLICIES[input.purpose];
  const channel = CHANNEL_POLICIES[input.channel];

  const system = `You are the planning layer of a ghostwriting system. You produce a brief, never a post.

The writer who receives this brief will not read the source. Everything they need must be in the brief.

PURPOSE: ${policy.label}
Objective: ${policy.objective}
Audience state: ${policy.audienceState}
Offer mention: ${policy.offerMention} (max ${policy.maxOfferMentions} mentions)
Allowed CTAs: ${policy.allowedCtas.join("; ")}
Forbidden CTAs: ${policy.forbiddenCtas.join("; ")}
Required structure: ${policy.structure.join(" → ")}
Required proof: ${policy.proofRequired.join("; ")}
Forbidden moves: ${policy.forbiddenMoves.join("; ")}

CHANNEL: ${channel.label}
Max characters: ${channel.maxChars}
Hook max characters: ${channel.hookMaxChars}
Max hashtags: ${channel.maxHashtags} | Max links: ${channel.maxLinks}

Rules:
1. The angle must be a specific argument, not a topic.
2. The core claim must be defensible from the provided atoms only.
3. Choose a CTA from the allowed list. Never invent one.
4. Pick awareness level from: ${AWARENESS_BY_PURPOSE[input.purpose].join(", ")}.
5. proofAtomIds must be a subset of the provided atom IDs.
6. If the atoms cannot support a claim, choose a smaller claim.
7. Stay inside the source's actual subject. The audience block tells you who reads, not what the source says. If the source is not about the audience's operational domain, do not pretend it is: extract the transferable principle it genuinely supports and make the bridge explicit. Never invent a domain example (a client, a handoff, a number) that the atoms do not contain.

Return JSON: { "icpSegment", "awarenessLevel", "angle", "coreClaim", "cta", "toneNotes", "proofAtomIds" }`;

  const user = [
    renderContext(profileMap, input.purpose),
    "",
    "## SOURCE",
    `Title: ${sourceRow.title ?? "Untitled"}`,
    `Kind: ${sourceRow.kind} | Words: ${sourceRow.wordCount}`,
    "",
    "## AVAILABLE ATOMS",
    renderAtoms(selected),
  ].join("\n");

  const result = await completeJson(
    briefSchema,
    [
      { role: "system", content: system },
      { role: "user", content: user },
    ],
    { tier: "strong", temperature: 0.4, maxTokens: 3_000, thinking: "disabled" },
  );

  await recordLlmCall("brief", result.completion, {
    runId: input.runId,
    sourceId: input.sourceId,
    purpose: input.purpose,
    channel: input.channel,
  });

  const allowedIds = new Set(selected.map(({ atom }) => atom.id));
  let proofAtomIds = result.data.proofAtomIds.filter((id) => allowedIds.has(id));
  if (proofAtomIds.length === 0) {
    proofAtomIds = selected.slice(0, 3).map(({ atom }) => atom.id);
  }

  let cta = result.data.cta.trim();
  const normalizedCta = cta.toLowerCase();
  const ctaForbidden = policy.forbiddenCtas.some((forbidden) =>
    normalizedCta.includes(forbidden.toLowerCase()),
  );
  if (ctaForbidden) cta = policy.allowedCtas[0];

  const allowedAwareness = AWARENESS_BY_PURPOSE[input.purpose];
  const awarenessLevel = allowedAwareness.includes(result.data.awarenessLevel)
    ? result.data.awarenessLevel
    : (allowedAwareness[0] as z.infer<typeof awarenessLevelSchema>);

  const [created] = await db
    .insert(briefs)
    .values({
      sourceId: input.sourceId,
      purpose: input.purpose,
      channel: input.channel,
      icpSegment: result.data.icpSegment,
      awarenessLevel,
      angle: result.data.angle,
      coreClaim: result.data.coreClaim,
      atomIds: proofAtomIds,
      profilesUsed,
      cta,
      constraints: {
        maxChars: channel.maxChars,
        hookMaxChars: channel.hookMaxChars,
        maxHashtags: channel.maxHashtags,
        maxLinks: channel.maxLinks,
        offerMention: policy.offerMention,
        forbiddenCtas: policy.forbiddenCtas,
      },
    })
    .returning();

  return {
    brief: created,
    source: sourceRow,
    profiles: profileMap,
    selected,
  };
}
