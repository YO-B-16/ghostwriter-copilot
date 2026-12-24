import "dotenv/config";
import { closeDb } from "@/db/client";
import { saveProfile, activateProfile } from "@/lib/profiles/service";
import type { ProfileType } from "@/lib/schemas/profiles";
import { PERSONAS } from "@/lib/personas";
import { getOrCreateIdentity, setActiveIdentity, slugify } from "@/lib/identity/service";

const PROFILE_TYPES: ProfileType[] = [
  "business_context",
  "brand_voice",
  "marketing_strategy",
  "icp_profile",
  "personal_profile",
];

async function main() {
  const arg = process.argv[2];

  if (!arg || arg === "--list") {
    console.log("Available personas:\n");
    for (const persona of Object.values(PERSONAS)) {
      console.log(`  ${persona.id} — ${persona.name} (${persona.company})`);
      console.log(`    ${persona.description}\n`);
    }
    console.log("Usage: npm run persona -- <id>");
    return;
  }

  const persona = PERSONAS[arg];
  if (!persona) {
    console.error(`Unknown persona: ${arg}. Run with --list to see options.`);
    process.exitCode = 1;
    return;
  }

  const identity = await getOrCreateIdentity({
    slug: slugify(persona.name),
    name: persona.name,
    company: persona.company,
  });
  await setActiveIdentity(identity.id);

  console.log(`\nLoading persona: ${persona.name} (${persona.company})`);
  console.log(`Identity: ${identity.name} (${identity.slug})`);
  console.log(`Synthetic: ${persona.description}\n`);

  for (const type of PROFILE_TYPES) {
    const { profile, completeness } = await saveProfile(
      type,
      persona.profiles[type],
      `persona:${persona.id}`,
      identity.id,
    );
    await activateProfile(type, identity.id);
    console.log(
      `  ${type.padEnd(22)} v${profile.version} · ${completeness.percent}% · activated`,
    );
  }

  console.log("\nDone. Switch identities from the header, or run: npm run db:seed");
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await closeDb();
  });
