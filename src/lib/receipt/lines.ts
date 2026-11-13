/**
 * Receipt line definitions. Each line is computed from provider usage plus
 * values imported from src/content/methodology.ts only. No numbers live here.
 * Formula: see the header of methodology.ts (agent 4, methodology v1.0).
 *
 * To change what the receipt shows, edit this list (and methodology.ts).
 * The UI renders whatever lines come back, grouped by category.
 */
import { REFERENCES, RECEIPT_NOTES, type ReferenceValue } from "@/content/methodology";
import type { ReceiptCategory, ReceiptLine, TokenUsage } from "@/lib/types";

export interface Range {
  value: number;
  low: number;
  high: number;
}

export interface LineContext {
  usage: TokenUsage | null;
  refs: Record<string, ReferenceValue | undefined>;
  /** Tokens the model generated (output + thinking); null without usage. */
  generated: number | null;
  /** Energy estimate, shared by the water lines; null if it can't be computed. */
  energy: Range | null;
}

type Built = Omit<ReceiptLine, "id" | "category" | "label" | "note"> & { note?: string };

export interface LineDef {
  id: string;
  category: ReceiptCategory;
  label: string;
  build(ctx: LineContext): Built;
}

const REFS = REFERENCES as Record<string, ReferenceValue | undefined>;

export function note(id: string, fallback = ""): string {
  return RECEIPT_NOTES[id] ?? fallback;
}

/** A qualitative stand-in when a needed input is missing, so the category still appears. */
function unavailable(sourceIds: string[], why: string): Built {
  return { value: null, unit: "", kind: "qualitative", sourceIds, note: why };
}

function tokenBreakdown(u: TokenUsage): string {
  const parts = [`${u.promptTokens} read`, `${u.outputTokens} written`];
  if (u.thoughtsTokens) parts.push(`${u.thoughtsTokens} thinking`);
  return parts.join(", ");
}

function uniq(ids: string[]): string[] {
  return [...new Set(ids)];
}

export function energyRange(generated: number | null, refs: LineContext["refs"]): Range | null {
  const f = refs.energyWhPerOutputToken;
  if (generated === null || !f) return null;
  return {
    value: generated * f.value,
    low: generated * (f.low ?? f.value),
    high: generated * (f.high ?? f.value),
  };
}

const NO_USAGE = "The API didn't report token counts for this answer, so we can't estimate it.";

export const LINE_DEFS: LineDef[] = [
  {
    id: "tokens",
    category: "usage",
    label: "Tokens processed",
    build: ({ usage }) =>
      usage
        ? {
            value: usage.totalTokens,
            unit: "tokens",
            kind: "provider_reported",
            sourceIds: [],
            note: `${note("tokens")} This answer: ${tokenBreakdown(usage)}.`,
          }
        : unavailable([], "The API didn't report token counts for this answer."),
  },
  {
    id: "energy",
    category: "electricity",
    label: "Electricity for this answer",
    build: ({ energy, refs }) => {
      const f = refs.energyWhPerOutputToken;
      if (!energy || !f) return unavailable(["google-2025-gemini-footprint"], NO_USAGE);
      return { ...energy, unit: "Wh", kind: "modelled_estimate", sourceIds: f.sourceIds };
    },
  },
  {
    id: "water_onsite",
    category: "water",
    label: "Cooling water at the data center (on-site)",
    build: ({ energy, refs }) => {
      const f = refs.onsiteWaterMlPerWh;
      if (!energy || !f) return unavailable(["google-2025-gemini-footprint"], NO_USAGE);
      return {
        value: energy.value * f.value,
        low: energy.low * f.value,
        high: energy.high * f.value,
        unit: "mL",
        kind: "modelled_estimate",
        sourceIds: uniq([...f.sourceIds, ...(refs.energyWhPerOutputToken?.sourceIds ?? [])]),
      };
    },
  },
  {
    id: "water_offsite",
    category: "water",
    label: "Water at power plants making the electricity (off-site)",
    build: ({ energy, refs }) => {
      const f = refs.gridWaterMlPerWhGeorgia;
      if (!energy || !f) return unavailable(["google-2025-gemini-footprint"], NO_USAGE);
      return {
        value: energy.value * f.value,
        low: energy.low * (f.low ?? f.value),
        high: energy.high * (f.high ?? f.value),
        unit: "mL",
        kind: "modelled_estimate",
        sourceIds: f.sourceIds,
      };
    },
  },
  {
    id: "minerals",
    category: "minerals",
    label: "Minerals in the chips and servers",
    build: () => ({
      value: null,
      unit: "",
      kind: "qualitative",
      sourceIds: ["crawford-2021-atlas", "google-2025-gemini-footprint"],
    }),
  },
  {
    id: "reference",
    category: "electricity",
    label: "Google's median Gemini Apps prompt (May 2025)",
    build: ({ refs }) => {
      const e = refs.googleMedianPromptEnergyWh;
      if (!e) return unavailable(["google-2025-gemini-footprint"], "Reference figure unavailable.");
      return {
        value: e.value,
        unit: e.unit,
        kind: "published_reference",
        sourceIds: uniq([...e.sourceIds, ...(refs.googleMedianPromptWaterMl?.sourceIds ?? [])]),
      };
    },
  },
];

export function buildLines(usage: TokenUsage | null, defs: LineDef[] = LINE_DEFS): ReceiptLine[] {
  const generated = usage ? usage.outputTokens + (usage.thoughtsTokens ?? 0) : null;
  const ctx: LineContext = { usage, refs: REFS, generated, energy: energyRange(generated, REFS) };
  return defs.map((d) => {
    const { note: builtNote, ...rest } = d.build(ctx);
    return { id: d.id, category: d.category, label: d.label, ...rest, note: builtNote ?? note(d.id) };
  });
}
