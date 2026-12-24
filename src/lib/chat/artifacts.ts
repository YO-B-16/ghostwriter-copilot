export type ChatPostArtifact = {
  kind: "posts";
  runId: string;
  brief: { angle: string; claim: string; cta: string };
  variants: Array<{
    variant: number;
    revision: number;
    content: string;
    gates: Array<{
      gate: string;
      verdict: "pass" | "warn" | "fail";
      score: number | null;
      issues: string[];
    }>;
  }>;
};
