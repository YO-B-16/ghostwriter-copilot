import "dotenv/config";
import { closeDb } from "@/db/client";
import { getIdentityBySlug } from "@/lib/identity/service";
import { addVoiceSamples, listVoiceSamples } from "@/lib/voice/service";
import { analyzeVoice } from "@/lib/voice/analyze";

const SAMPLES = [
  {
    channel: "x",
    sourceUrl: "https://x.com/AlexHormozi/status/2130714539629158614",
    content:
      "Your success in life is 99% determined by whether you fear regret or failure more.",
  },
  {
    channel: "x",
    sourceUrl: "https://x.com/AlexHormozi/status/2130404235879838113",
    content:
      "Hot take: Hiring for experience is a mistake. Circumstances never repeat. The situation or the era is different, but they still copy-paste a solution that doesn't work anymore. And they're not as hungry as someone trying to prove themselves. Smart & hungry > track record",
  },
  {
    channel: "x",
    sourceUrl: "https://x.com/AlexHormozi/status/2130086202216718519",
    content:
      "You must be the most potent undiluted distilled version of the values you hope get spread through the organization. People care 0 about what you say, and everything about what you do. Like parenting, values are caught not taught. Modeling > explanation.",
  },
  {
    channel: "x",
    sourceUrl: "https://x.com/AlexHormozi/status/2129965406605517060",
    content:
      "I used to think centralization was cheaper. But if you have two revenue lines, it's better to have two teams fully focused. Yes it's more payroll, but they'll move so much faster because they don't need to constantly coordinate. You'll pay more & get more.",
  },
  {
    channel: "x",
    sourceUrl: "https://x.com/AlexHormozi/status/2129799059611512978",
    content:
      "Growth is like an accordion. You grow. Then you contract. A leading indicator of low standards is expanding without any cutting. It's impossible to get every hire, product, and initiative right. If you aren't cutting, you have cancers draining you, and you don't know it yet.",
  },
  {
    channel: "linkedin",
    sourceUrl:
      "https://www.linkedin.com/posts/alexhormozi_you-cant-wish-for-both-growth-and-comfort-activity-7535394050690945024-01o0",
    content:
      "You can't wish for both growth and comfort. The price of the first is the second. - Alex ✊🏽",
  },
  {
    channel: "linkedin",
    sourceUrl:
      "https://www.linkedin.com/posts/alexhormozi_if-you-want-the-real-secret-to-sales-activity-7535017693784023041-xTph",
    content:
      "If you want the real secret to sales... It's not getting the other person to like you. It's learning to like the other person. Good salesmen get someone to understand. Great salesmen get someone to feel understood. - Alex ✊🏽",
  },
  {
    channel: "linkedin",
    sourceUrl:
      "https://www.linkedin.com/posts/alexhormozi_to-succeed-you-just-need-to-do-so-many-reps-activity-7429208019621580800-larl",
    content:
      "To succeed you just need to do so many reps that it would be unreasonable for you to fail.",
  },
];

async function main() {
  const identity = await getIdentityBySlug("alex-hormozi");
  if (!identity) throw new Error("Run npm run hormozi:fixture first.");

  const existing = await listVoiceSamples(identity.id, 100);
  const seen = new Set(existing.map((sample) => sample.content.trim()));
  const fresh = SAMPLES.filter((sample) => !seen.has(sample.content.trim()));

  if (fresh.length > 0) {
    await addVoiceSamples(fresh, identity.id);
  }

  console.log(
    `Voice samples: ${fresh.length} added, ${existing.length} already present.`,
  );

  if (process.argv.includes("--analyze")) {
    const result = await analyzeVoice(identity.id);
    console.log(
      `Voice derived from ${result.samples} samples. Updated: ${result.profilesUpdated.join(", ")}.`,
    );
    console.log("Signature phrases:", result.analysis.signature_phrases);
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
