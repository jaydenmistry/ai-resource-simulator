/**
 * Receipt line definitions. Each line is computed from provider usage plus
 * values imported from src/content/methodology.ts only. No numbers live here.
 *
 * To change what the receipt shows, edit this list (and methodology.ts).
 * The UI renders whatever lines come back, grouped by category.
 */
import { REFERENCES, RECEIPT_NOTES, type ReferenceValue } from "@/content/methodology";
import type { ReceiptCategory, ReceiptLine, TokenUsage } from "@/lib/types";

export interface LineContext {
  usage: TokenUsage | null;
  refs: Record<string, ReferenceValue | undefined>;
}

export interface LineDef {
  id: string;
  category: ReceiptCategory;
  label: string;
  build(ctx: LineContext): Omit<ReceiptLine, "id" | "category" | "label" | "note"> & { note?: string };
}

const refs = REFERENCES as Record<string, ReferenceValue | undefined>;

export function note(id: string, fallback = ""): string {
  return RECEIPT_NOTES[id] ?? fallback;
}

function rangeOf(r: ReferenceValue) {
  return { value: r.value, low: r.low ?? r.value, high: r.high ?? r.value };
}

/** A qualitative stand-in when a needed reference is missing, so the category still appears. */
function pending(sourceIds: string[]) {
  return {
    value: null,
    unit: "",
    kind: "qualitative" as const,
    sourceIds,
    note: "We don't have a defensible per-answer figure for this yet.",
  };
}

function tokenBreakdown(u: TokenUsage): string {
  const parts = [`${u.promptTokens} in`, `${u.outputTokens} out`];
  if (u.thoughtsTokens) parts.push(`${u.thoughtsTokens} thinking`);
  return parts.join(", ");
}

/** PROVISIONAL formula until agent 4's spec lands: one answer ≈ one median Gemini Apps prompt. */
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
            note: `${note("tokens")} (${tokenBreakdown(usage)})`,
          }
        : { ...pending([]), note: "The API didn't report token counts for this answer." },
  },
  {
    id: "energy",
    category: "electricity",
    label: "Electricity for this answer",
    build: ({ refs: r }) => {
      const ref = r.googleMedianPromptEnergyWh;
      if (!ref) return pending(["google-2025-gemini-footprint"]);
      return { ...rangeOf(ref), unit: ref.unit, kind: "modelled_estimate", sourceIds: ref.sourceIds };
    },
  },
  {
    id: "water_onsite",
    category: "water",
    label: "Water for cooling (on-site)",
    build: ({ refs: r }) => {
      const ref = r.googleMedianPromptWaterMl;
      if (!ref) return pending(["google-2025-gemini-footprint"]);
      return { ...rangeOf(ref), unit: ref.unit, kind: "modelled_estimate", sourceIds: ref.sourceIds };
    },
  },
  {
    id: "water_offsite",
    category: "water",
    label: "Water to generate the electricity (off-site)",
    build: () => pending(["google-2025-gemini-footprint"]),
  },
  {
    id: "minerals",
    category: "minerals",
    label: "Minerals in the chips and servers",
    build: () => ({
      value: null,
      unit: "",
      kind: "qualitative",
      sourceIds: ["google-2025-gemini-footprint"],
    }),
  },
];

export function buildLines(usage: TokenUsage | null, defs: LineDef[] = LINE_DEFS): ReceiptLine[] {
  const ctx: LineContext = { usage, refs };
  return defs.map((d) => {
    const built = d.build(ctx);
    const { note: builtNote, ...rest } = built;
    return {
      id: d.id,
      category: d.category,
      label: d.label,
      ...rest,
      note: builtNote ?? note(d.id),
    };
  });
}
