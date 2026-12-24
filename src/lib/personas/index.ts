import type { ProfileType } from "@/lib/schemas/profiles";
import { MARCUS_VALE } from "./marcus-vale";

export type Persona = {
  id: string;
  name: string;
  company: string;
  description: string;
  profiles: Record<ProfileType, Record<string, unknown>>;
};

export const PERSONAS: Record<string, Persona> = {
  marcus_vale: {
    id: "marcus_vale",
    name: "Marcus Vale",
    company: "Vantage Labs",
    description:
      "Synthetic acquisition operator. Offer math, owner bottleneck, blunt numeric voice. Fictional; not a real person.",
    profiles: MARCUS_VALE,
  },
};
