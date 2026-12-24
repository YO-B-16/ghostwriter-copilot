import { and, desc, eq } from "drizzle-orm";
import { getActiveIdentityId } from "@/lib/identity/service";
import { getDb } from "@/db/client";
import { profiles, profileVersions } from "@/db/schema";
import { parseProfile, type ProfileType } from "@/lib/schemas/profiles";
import {
  canActivate,
  scoreCompleteness,
  type CompletenessReport,
} from "@/lib/profiles/completeness";

export type ProfileRow = typeof profiles.$inferSelect;

export class ProfileValidationError extends Error {
  readonly errors: string[];

  constructor(errors: string[]) {
    super("Profile failed schema validation.");
    this.name = "ProfileValidationError";
    this.errors = errors;
  }
}

export class ProfileNotFoundError extends Error {
  constructor(type: ProfileType) {
    super(`No profile exists for type "${type}".`);
    this.name = "ProfileNotFoundError";
  }
}

export class ProfileIncompleteError extends Error {
  readonly report: CompletenessReport;

  constructor(report: CompletenessReport) {
    super("Profile is below the activation threshold.");
    this.name = "ProfileIncompleteError";
    this.report = report;
  }
}

export async function listProfiles(identityId?: string): Promise<ProfileRow[]> {
  const id = identityId ?? (await getActiveIdentityId());
  return getDb()
    .select()
    .from(profiles)
    .where(eq(profiles.identityId, id))
    .orderBy(desc(profiles.updatedAt));
}

export async function getProfile(
  type: ProfileType,
  identityId?: string,
): Promise<ProfileRow | null> {
  const id = identityId ?? (await getActiveIdentityId());
  const rows = await getDb()
    .select()
    .from(profiles)
    .where(and(eq(profiles.identityId, id), eq(profiles.type, type)))
    .limit(1);
  return rows[0] ?? null;
}

export type SaveProfileResult = {
  profile: ProfileRow;
  completeness: CompletenessReport;
};

/**
 * Validates, scores, and persists a profile. Every save writes an immutable
 * version row; the current row is a pointer to the latest version.
 */
export async function saveProfile(
  type: ProfileType,
  json: unknown,
  reason = "update",
  identityId?: string,
): Promise<SaveProfileResult> {
  const identity = identityId ?? (await getActiveIdentityId());
  const parsed = parseProfile(type, json);
  if (!parsed.ok) throw new ProfileValidationError(parsed.errors);

  const data = parsed.data;
  const report = scoreCompleteness(type, data);
  const db = getDb();

  return db.transaction(async (tx) => {
    const existing = await tx
      .select()
      .from(profiles)
      .where(and(eq(profiles.identityId, identity), eq(profiles.type, type)))
      .limit(1);

    if (existing[0]) {
      const current = existing[0];
      const nextVersion = current.version + 1;
      const nextStatus =
        current.status === "active" && !canActivate(report)
          ? "draft"
          : current.status;

      const [updated] = await tx
        .update(profiles)
        .set({
          json: data,
          version: nextVersion,
          completeness: report.percent,
          status: nextStatus,
          updatedAt: new Date(),
        })
        .where(eq(profiles.id, current.id))
        .returning();

      await tx.insert(profileVersions).values({
        profileId: current.id,
        version: nextVersion,
        json: data,
        completeness: report.percent,
        reason,
      });

      return { profile: updated, completeness: report };
    }

    const [created] = await tx
      .insert(profiles)
      .values({
        identityId: identity,
        type,
        version: 1,
        status: "draft",
        completeness: report.percent,
        json: data,
      })
      .returning();

    await tx.insert(profileVersions).values({
      profileId: created.id,
      version: 1,
      json: data,
      completeness: report.percent,
      reason: "initial",
    });

    return { profile: created, completeness: report };
  });
}

export async function activateProfile(
  type: ProfileType,
  identityId?: string,
): Promise<SaveProfileResult> {
  const id = identityId ?? (await getActiveIdentityId());
  const existing = await getProfile(type, id);
  if (!existing) throw new ProfileNotFoundError(type);

  const report = scoreCompleteness(type, existing.json);
  if (!canActivate(report)) throw new ProfileIncompleteError(report);

  const [updated] = await getDb()
    .update(profiles)
    .set({ status: "active", updatedAt: new Date() })
    .where(eq(profiles.id, existing.id))
    .returning();

  return { profile: updated, completeness: report };
}

export async function listProfileVersions(profileId: string) {
  return getDb()
    .select()
    .from(profileVersions)
    .where(eq(profileVersions.profileId, profileId))
    .orderBy(desc(profileVersions.version));
}
