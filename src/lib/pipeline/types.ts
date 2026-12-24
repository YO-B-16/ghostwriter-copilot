export const PIPELINE_STEPS = [
  "ingest",
  "normalize",
  "atomize",
  "select_atoms",
  "build_brief",
  "draft",
  "gates",
  "revise",
] as const;

export type PipelineStepName = (typeof PIPELINE_STEPS)[number];

export type StepMeta = {
  label: string;
  description: string;
};

export const STEP_META: Record<PipelineStepName, StepMeta> = {
  ingest: {
    label: "Ingest",
    description:
      "Paste, URL extraction, or YouTube captions. Stores the raw text with its extraction method and confidence.",
  },
  normalize: {
    label: "Normalize",
    description:
      "Clean whitespace, remove boilerplate, chunk long documents, and compute a content hash to detect duplicates.",
  },
  atomize: {
    label: "Atomize",
    description:
      "Extract stories, claims, statistics, frameworks, quotes and objections with a locator back to the source.",
  },
  select_atoms: {
    label: "Select",
    description:
      "Rank atoms against the purpose and ICP beliefs using lexical retrieval, then keep the smallest sufficient set.",
  },
  build_brief: {
    label: "Brief",
    description:
      "Turn the intent into a structured brief: purpose, channel, awareness level, angle, claim, proof and CTA policy.",
  },
  draft: {
    label: "Draft",
    description:
      "Generate variants from the brief with the voice card and retrieved exemplars, not from the raw transcript.",
  },
  gates: {
    label: "Gates",
    description:
      "Grounding, voice, purpose fit, platform fit, claims and safety. A failing gate blocks export.",
  },
  revise: {
    label: "Revise",
    description:
      "At most two targeted revisions driven by the gate issues. Unresolved failures are surfaced, not hidden.",
  },
};

export type GateName =
  | "grounding"
  | "voice"
  | "purpose_fit"
  | "platform_fit"
  | "claims_and_boundaries"
  | "safety";

export const GATE_LABELS: Record<GateName, string> = {
  grounding: "Grounding",
  voice: "Voice",
  purpose_fit: "Purpose fit",
  platform_fit: "Platform fit",
  claims_and_boundaries: "Claims & boundaries",
  safety: "Safety",
};

export type GateResult = {
  gate: GateName;
  verdict: "pass" | "warn" | "fail";
  score?: number;
  issues: string[];
  details?: Record<string, unknown>;
};
