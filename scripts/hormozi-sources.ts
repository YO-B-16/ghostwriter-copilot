import "dotenv/config";
import { closeDb } from "@/db/client";
import { extractAtomsForSource } from "@/lib/atoms/extract";
import { getIdentityBySlug } from "@/lib/identity/service";
import { ingestSource } from "@/lib/ingest";

const VIDEOS = [
  "https://www.youtube.com/watch?v=NA61omfYgvI",
  "https://www.youtube.com/watch?v=O1As2zxy0es",
  "https://www.youtube.com/watch?v=sGv2BTUCcCM",
];

const ARTICLES = [
  "https://www.acquisition.com/training",
  "https://www.acquisition.com/",
];

async function main() {
  const identity = await getIdentityBySlug("alex-hormozi");
  if (!identity) {
    throw new Error("Run npm run hormozi:fixture first.");
  }

  const inputs = [
    ...VIDEOS.map((url) => ({ mode: "youtube" as const, url })),
    ...ARTICLES.map((url) => ({ mode: "url" as const, url })),
  ];

  for (const input of inputs) {
    const label = input.url;
    process.stdout.write(`\n${label}\n  ingest … `);

    try {
      const { source, duplicate } = await ingestSource(input, identity.id);
      console.log(
        duplicate
          ? `already stored (${source.wordCount} words)`
          : `ok (${source.wordCount} words, ${source.extractionMethod})`,
      );

      if (duplicate) {
        console.log("  atoms: skipped (source already existed)");
        continue;
      }

      process.stdout.write("  atoms … ");
      const result = await extractAtomsForSource(source.id);
      console.log(
        `${result.atoms.length} kept from ${result.stats.proposed} proposed across ${result.stats.chunks} chunks`,
      );
    } catch (error) {
      console.log(
        `failed: ${error instanceof Error ? error.message : "unknown"}`,
      );
    }
  }

  console.log("\nDone. Sources are scoped to the Alex Hormozi reference identity.");
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await closeDb();
  });
