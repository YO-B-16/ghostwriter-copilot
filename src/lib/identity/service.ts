import { asc, eq } from "drizzle-orm";
import { getDb } from "@/db/client";
import { appSettings, identities, type Identity } from "@/db/schema";

export function slugify(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^\w\s-]/g, "")
    .trim()
    .replace(/[\s_-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

export async function listIdentities(): Promise<Identity[]> {
  return getDb()
    .select()
    .from(identities)
    .orderBy(asc(identities.createdAt));
}

export async function getIdentity(id: string): Promise<Identity | null> {
  const rows = await getDb()
    .select()
    .from(identities)
    .where(eq(identities.id, id))
    .limit(1);
  return rows[0] ?? null;
}

export async function getIdentityBySlug(slug: string): Promise<Identity | null> {
  const rows = await getDb()
    .select()
    .from(identities)
    .where(eq(identities.slug, slug))
    .limit(1);
  return rows[0] ?? null;
}

export async function getActiveIdentity(): Promise<Identity> {
  const db = getDb();
  const [settings] = await db
    .select()
    .from(appSettings)
    .where(eq(appSettings.id, 1))
    .limit(1);

  if (settings?.activeIdentityId) {
    const identity = await getIdentity(settings.activeIdentityId);
    if (identity && identity.status === "active") return identity;
  }

  const all = await listIdentities();
  const first = all.find((identity) => identity.status === "active") ?? all[0];
  if (!first) throw new Error("No identity configured. Create one in Identities.");
  await setActiveIdentity(first.id);
  return first;
}

export async function getActiveIdentityId(): Promise<string> {
  return (await getActiveIdentity()).id;
}

export async function setActiveIdentity(id: string): Promise<void> {
  const identity = await getIdentity(id);
  if (!identity) throw new Error("Identity not found.");

  const db = getDb();
  const [existing] = await db
    .select()
    .from(appSettings)
    .where(eq(appSettings.id, 1))
    .limit(1);

  if (existing) {
    await db
      .update(appSettings)
      .set({ activeIdentityId: id, updatedAt: new Date() })
      .where(eq(appSettings.id, 1));
  } else {
    await db.insert(appSettings).values({ id: 1, activeIdentityId: id });
  }
}

export async function createIdentity(input: {
  name: string;
  company?: string | null;
  metadata?: Record<string, unknown>;
}): Promise<Identity> {
  const base = slugify(input.name) || "identity";
  let slug = base;
  let suffix = 2;

  while (await getIdentityBySlug(slug)) {
    slug = `${base}-${suffix}`;
    suffix += 1;
  }

  const [created] = await getDb()
    .insert(identities)
    .values({
      name: input.name.trim(),
      company: input.company?.trim() || null,
      slug,
      metadata: input.metadata ?? {},
    })
    .returning();

  return created;
}

export async function getOrCreateIdentity(input: {
  slug: string;
  name: string;
  company?: string | null;
}): Promise<Identity> {
  const existing = await getIdentityBySlug(input.slug);
  if (existing) return existing;
  return createIdentity({ name: input.name, company: input.company });
}
