import "dotenv/config";
import { eq } from "drizzle-orm";
import { closeDb, getDb } from "@/db/client";
import { identities } from "@/db/schema";
import {
  createIdentity,
  getIdentityBySlug,
  setActiveIdentity,
} from "@/lib/identity/service";
import { activateProfile, saveProfile } from "@/lib/profiles/service";
import type { ProfileType } from "@/lib/schemas/profiles";
import { HORMOZI } from "./hormozi-fixture";

const TYPES: ProfileType[] = [
  "business_context",
  "brand_voice",
  "marketing_strategy",
  "icp_profile",
  "personal_profile",
];

const METADATA = {
  subject: "Alex Hormozi",
};

async function main() {
  let identity = await getIdentityBySlug("alex-hormozi");

  if (!identity) {
    identity = await createIdentity({
      name: "Alex Hormozi",
      company: "Acquisition.com",
      metadata: METADATA,
    });
  } else {
    await getDb()
      .update(identities)
      .set({ metadata: METADATA, updatedAt: new Date() })
      .where(eq(identities.id, identity.id));
  }

  await setActiveIdentity(identity.id);
  console.log(`Identity: ${identity.name} (${identity.slug})`);

  for (const type of TYPES) {
    const { profile, completeness } = await saveProfile(
      type,
      HORMOZI[type],
      "hormozi_public_fixture",
      identity.id,
    );
    await activateProfile(type, identity.id);
    console.log(
      `  ${type.padEnd(22)} v${profile.version} · ${completeness.percent}% · activated`,
    );
  }

  console.log("\nNext: npm run hormozi:sources");
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await closeDb();
  });
