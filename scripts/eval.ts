import "dotenv/config";
import { count, desc, eq } from "drizzle-orm";
import { closeDb, getDb } from "../src/db/client";
import { atoms, evalCases, evalScores, sources } from "../src/db/schema";
import { loadProfiles } from "../src/lib/pipeline/brief";
import { getActiveIdentityId } from "../src/lib/identity/service";
import {
  BASELINES,
  runBaseline,
  type Baseline,
} from "../src/lib/eval/baselines";
import { EVAL_DIMENSIONS, scorePost } from "../src/lib/eval/score";
import type { Channel, Purpose } from "../src/lib/policy/purposes";

type Args = {
  limit: number;
  purpose: Purpose;
  channel: Channel;
  baselines: Baseline[];
  sourceId?: string;
};

function parseArgs(): Args {
  const args = process.argv.slice(2);
  const get = (name: string) =>
    args.find((arg) => arg.startsWith(`--${name}=`))?.split("=").slice(1).join("=");

  const purpose = (get("purpose") ?? "attract") as Purpose;
  const channel = (get("channel") ?? "linkedin") as Channel;
  const limit = Number(get("limit") ?? 1);
  const sourceId = get("source");
  const baselineArg = get("baselines");

  const baselines = baselineArg
    ? (baselineArg.split(",") as Baseline[])
    : [...BASELINES];

  for (const baseline of baselines) {
    if (!BASELINES.includes(baseline)) {
      throw new Error(`Unknown baseline: ${baseline}`);
    }
  }

  return { limit, purpose, channel, baselines, sourceId };
}

async function main() {
  const args = parseArgs();
  const db = getDb();
  const batch = new Date().toISOString();
  const profiles = await loadProfiles();

  const counts = await db
    .select({ sourceId: atoms.sourceId, value: count() })
    .from(atoms)
    .groupBy(atoms.sourceId);

  const atomCounts = new Map(counts.map((row) => [row.sourceId, row.value]));

  const identityId = await getActiveIdentityId();
  let sourceRows = await db
    .select()
    .from(sources)
    .where(eq(sources.identityId, identityId))
    .orderBy(desc(sources.createdAt));

  if (args.sourceId) {
    sourceRows = sourceRows.filter((source) => source.id === args.sourceId);
  }

  sourceRows = sourceRows
    .filter((source) => (atomCounts.get(source.id) ?? 0) > 0)
    .slice(0, args.limit);

  if (sourceRows.length === 0) {
    throw new Error("No sources with atoms found. Ingest and extract first.");
  }

  console.log(
    `Evaluating ${sourceRows.length} source(s) · purpose=${args.purpose} · channel=${args.channel} · baselines=${args.baselines.join(",")}`,
  );

  for (const source of sourceRows) {
    for (const baseline of args.baselines) {
      const label = `${source.title ?? source.id} · ${args.purpose} · ${baseline}`;
      process.stdout.write(`  ${label} ... `);

      try {
        const generated = await runBaseline(baseline, {
          source,
          purpose: args.purpose,
          channel: args.channel,
          profiles,
        });

        const scored = await scorePost({
          content: generated.content,
          source,
          purpose: args.purpose,
          channel: args.channel,
          profiles,
        });

        const [created] = await db
          .insert(evalCases)
          .values({
            name: label,
            sourceId: source.id,
            purpose: args.purpose,
            channel: args.channel,
            baseline,
            batch,
            content: generated.content,
            model: generated.model,
            costUsd: generated.costUsd + scored.costUsd,
            notes: scored.scores.notes,
          })
          .returning();

        await db.insert(evalScores).values(
          EVAL_DIMENSIONS.map((dimension) => ({
            caseId: created.id,
            rater: "llm_judge" as const,
            dimension,
            score: scored.scores[dimension],
          })),
        );

        const total = EVAL_DIMENSIONS.reduce(
          (sum, dimension) => sum + scored.scores[dimension],
          0,
        );
        console.log(`ok (avg ${(total / EVAL_DIMENSIONS.length).toFixed(2)}/5)`);
      } catch (error) {
        console.log(
          `failed: ${error instanceof Error ? error.message : "unknown"}`,
        );
      }
    }
  }

  const rows = await db
    .select({
      baseline: evalCases.baseline,
      dimension: evalScores.dimension,
      score: evalScores.score,
    })
    .from(evalCases)
    .innerJoin(evalScores, eq(evalScores.caseId, evalCases.id))
    .where(eq(evalCases.batch, batch));

  const summary = new Map<string, Map<string, number[]>>();
  for (const row of rows) {
    const byDimension = summary.get(row.baseline) ?? new Map<string, number[]>();
    const list = byDimension.get(row.dimension) ?? [];
    list.push(row.score);
    byDimension.set(row.dimension, list);
    summary.set(row.baseline, byDimension);
  }

  console.log("\nBaseline averages (0–5, LLM judge):");
  console.log(
    ["baseline", ...EVAL_DIMENSIONS, "overall"].join("\t"),
  );

  for (const baseline of args.baselines) {
    const byDimension = summary.get(baseline);
    if (!byDimension) continue;

    const averages = EVAL_DIMENSIONS.map((dimension) => {
      const list = byDimension.get(dimension) ?? [];
      return list.length
        ? list.reduce((sum, value) => sum + value, 0) / list.length
        : 0;
    });

    const overall =
      averages.reduce((sum, value) => sum + value, 0) / averages.length;

    console.log(
      [baseline, ...averages.map((value) => value.toFixed(2)), overall.toFixed(2)].join(
        "\t",
      ),
    );
  }
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await closeDb();
  });
