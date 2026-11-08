/**
 * Evidence-backed constants for the resource receipt.
 *
 * Owner: agent 4 (research). PROVISIONAL placeholder written by the orchestrator so
 * agent 2 can build against a stable shape. Every value here must be checked and
 * replaced by agent 4 before shipping. Do not add numbers without a source id.
 */
import type { EvidenceKind } from "@/lib/types";

export const METHODOLOGY_VERSION = "0.0-provisional";

export interface ReferenceValue {
  id: string;
  label: string;
  value: number;
  low?: number;
  high?: number;
  unit: string;
  kind: Extract<EvidenceKind, "published_reference" | "modelled_estimate">;
  /** What workload/model the figure was published for (e.g. "median Gemini Apps text prompt, May 2025"). */
  appliesTo: string;
  sourceIds: string[];
  caveat: string;
}

/** PROVISIONAL — agent 4 to verify or replace. */
export const REFERENCES = {
  googleMedianPromptEnergyWh: {
    id: "googleMedianPromptEnergyWh",
    label: "Energy per median Gemini Apps text prompt",
    value: 0.24,
    unit: "Wh",
    kind: "published_reference",
    appliesTo: "Median Gemini Apps text prompt (Google, May 2025), not this app's model or prompt",
    sourceIds: ["google-2025-gemini-footprint"],
    caveat: "UNVERIFIED placeholder pending research review.",
  },
  googleMedianPromptWaterMl: {
    id: "googleMedianPromptWaterMl",
    label: "On-site cooling water per median Gemini Apps text prompt",
    value: 0.26,
    unit: "mL",
    kind: "published_reference",
    appliesTo: "Median Gemini Apps text prompt (Google, May 2025); excludes water used to generate electricity",
    sourceIds: ["google-2025-gemini-footprint"],
    caveat: "UNVERIFIED placeholder pending research review.",
  },
} satisfies Record<string, ReferenceValue>;

/** Plain-language notes for receipt lines, keyed by ReceiptLine.id. Agent 4 owns the wording. */
export const RECEIPT_NOTES: Record<string, string> = {
  tokens: "Reported by Google's API for this answer.",
  energy: "PROVISIONAL note.",
  water_onsite: "PROVISIONAL note.",
  water_offsite: "PROVISIONAL note.",
  minerals: "PROVISIONAL note.",
};
