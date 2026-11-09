/**
 * Evidence-backed constants for the resource receipt.
 *
 * Owner: agent 4 (research). Every number has a source id in SOURCES and a caveat.
 * Full claim -> source -> quote table: docs/research/EVIDENCE.md.
 *
 * RECEIPT FORMULA (implemented by agent 2 in src/lib/receipt/**):
 *
 *   n        = outputTokens + (thoughtsTokens ?? 0)          // tokens the model generated
 *   energy   = n × energyWhPerOutputToken.{value,low,high}    // Wh, modelled_estimate
 *   onsite   = energy × onsiteWaterMlPerWh.value              // mL, modelled_estimate
 *              (low uses energy.low, high uses energy.high)
 *   offsite  = energy × gridWaterMlPerWhGeorgia.value         // mL, modelled_estimate
 *              low  = energy.low  × gridWaterMlPerWhGeorgia.low
 *              high = energy.high × gridWaterMlPerWhGeorgia.high
 *   minerals = qualitative, value null
 *
 * Units are chosen so the multiplications need no conversion: 1 L/kWh == 1 mL/Wh.
 */
import type { EvidenceKind } from "@/lib/types";

export const METHODOLOGY_VERSION = "1.0";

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
  /** Optional: how the value/low/high were derived, in one or two sentences. */
  derivation?: string;
}

export const REFERENCES = {
  // ---- Published references (context only; NOT this answer's cost) ----
  googleMedianPromptEnergyWh: {
    id: "googleMedianPromptEnergyWh",
    label: "Google's median Gemini Apps text prompt: electricity",
    value: 0.24,
    unit: "Wh",
    kind: "published_reference",
    appliesTo:
      "Median Gemini Apps text prompt, May 2025 (Google's own measurement of its consumer app, not this app's model or your question)",
    sourceIds: ["google-2025-gemini-footprint"],
    caveat:
      "Google's own first-party figure, not independently audited. Counts AI chips, host CPU/memory, idle reserve machines and data-center overhead. Excludes training, networking and your device.",
  },
  googleMedianPromptWaterMl: {
    id: "googleMedianPromptWaterMl",
    label: "Google's median Gemini Apps text prompt: cooling water",
    value: 0.26,
    unit: "mL",
    kind: "published_reference",
    appliesTo:
      "Median Gemini Apps text prompt, May 2025. Water evaporated cooling Google's data centers only; does not include water used at power plants",
    sourceIds: ["google-2025-gemini-footprint"],
    caveat:
      "Uses Google's fleet-average consumptive WUE of 1.15 L/kWh. Individual sites vary widely.",
  },

  // ---- Factors used by the modelled receipt lines ----
  energyWhPerOutputToken: {
    id: "energyWhPerOutputToken",
    label: "Electricity per generated token",
    value: 0.00048,
    low: 0.0001,
    high: 0.0008,
    unit: "Wh/token",
    kind: "modelled_estimate",
    appliesTo:
      "Our assumption, derived from Google's median Gemini Apps prompt. Google did not publish token counts or a per-token figure.",
    sourceIds: ["google-2025-gemini-footprint"],
    caveat:
      "Google never said how many tokens its median prompt produced, so we assume 300–1,000. The app uses a small, low-cost Gemini Flash model that is probably more efficient than the Gemini Apps median, so the central value probably overstates it. Only generated tokens are counted, not the prompt you type: prompts here are capped short, so that effect is small.",
    derivation:
      "Central: 0.24 Wh ÷ an assumed 500 output tokens. High: 0.24 Wh ÷ 300 tokens. Low: Google's narrow 'existing approach' figure (0.10 Wh, AI chips only, most efficient data centers) ÷ 1,000 tokens.",
  },
  onsiteWaterMlPerWh: {
    id: "onsiteWaterMlPerWh",
    label: "Cooling water evaporated on-site per unit of electricity",
    value: 1.08,
    unit: "mL/Wh",
    kind: "modelled_estimate",
    appliesTo:
      "Ratio of Google's published median-prompt water to energy (0.26 mL ÷ 0.24 Wh), reflecting Google's 2024 fleet-average WUE of 1.15 L/kWh applied to non-overhead energy",
    sourceIds: ["google-2025-gemini-footprint"],
    caveat:
      "A fleet average. Google's paper reports 1.15 L/kWh for 2023 and 2024; Li et al. report site WUE from about 1 to 9 L/kWh depending on climate and season, and some sites use reclaimed rather than drinking water.",
    derivation: "0.26 mL / 0.24 Wh = 1.083 mL/Wh, rounded to 1.08.",
  },
  gridWaterMlPerWhGeorgia: {
    id: "gridWaterMlPerWhGeorgia",
    label: "Water consumed at power plants per unit of electricity (Georgia grid)",
    value: 1.6,
    low: 1.3,
    high: 2.3,
    unit: "mL/Wh",
    kind: "modelled_estimate",
    appliesTo:
      "Georgia's 2024 generation mix (EIA) weighted by NREL water-consumption factors per technology. Illustrative: assumes the answer was served from a Georgia data center, which we cannot confirm",
    sourceIds: ["eia-2024-georgia-electricity-profile", "macknick-2012-water-factors", "li-2025-making-ai-less-thirsty"],
    caveat:
      "Uses the physical grid mix, not Google's clean-energy contracts. Low and central count only steam-cooled plants (gas, nuclear, coal, biomass). The high end is Li et al.'s Georgia factor, which also counts evaporation from hydropower reservoirs.",
    derivation:
      "EIA 2024 Georgia net generation: gas combined-cycle 36.1%, nuclear 34.3%, coal 12.8%, other steam (gas steam turbine 2.1%, wood 3.6%) 5.7%, solar 6.6%, hydro 2.1%. Macknick 2012 cooling-tower medians (gal/MWh): NGCC 205, nuclear 672, coal 687 (other steam given the coal value; solar 1, hydro 0). Weighted median ≈ 432 gal/MWh ≈ 1.63 L/kWh. Macknick minimums give ≈ 1.27 L/kWh (low). High = Li et al.'s Georgia EWIF, 2.309 L/kWh; Macknick maximums give a similar ≈ 2.28 L/kWh.",
  },

  // ---- For relatable comparisons (same source as the reference figures) ----
  tvWatts: {
    id: "tvWatts",
    label: "Power draw of a modern TV",
    value: 100,
    unit: "W",
    kind: "published_reference",
    appliesTo: "The comparison Google uses for its 0.24 Wh figure (\"less than watching TV for 9 seconds\")",
    sourceIds: ["google-2025-gemini-footprint"],
    caveat: "Rough. TVs range from about 50 to 200 W.",
    derivation: "Seconds of TV = Wh × 3600 / 100 = Wh × 36.",
  },
  dropMl: {
    id: "dropMl",
    label: "Volume of one drop of water",
    value: 0.05,
    unit: "mL",
    kind: "published_reference",
    appliesTo: "The standard drop Google uses (\"0.26 mL equals five drops\")",
    sourceIds: ["google-2025-gemini-footprint"],
    caveat: "A convention. Real drops vary.",
    derivation: "Drops = mL / 0.05 = mL × 20.",
  },
} satisfies Record<string, ReferenceValue>;

/**
 * Plain-language notes for receipt lines, keyed by ReceiptLine.id. Agent 4 owns the wording.
 * Placeholders in {braces} are optional for agent 2 to fill; the text reads fine with them removed.
 */
export const RECEIPT_NOTES: Record<string, string> = {
  tokens:
    "Counted by Google's API for this exact answer. Tokens are the word-pieces the model reads and writes, and they're the only number on this receipt that was measured.",
  energy:
    "Our estimate, not a meter reading: the tokens this answer generated, multiplied by an electricity-per-token figure based on Google's published median prompt. Google doesn't report energy for individual answers, so the range is wide.",
  water_onsite:
    "Water evaporated in cooling towers so the chips don't overheat, estimated from Google's fleet-average water efficiency. Each data center is different, and some use recycled water.",
  water_offsite:
    "Water evaporated at the power plants making the electricity, assuming Georgia's grid (gas, nuclear and coal plants cool with water). Here this is usually larger than the cooling water, and company per-prompt figures leave it out.",
  minerals:
    "No credible per-answer number exists. This answer ran on chips and servers made from mined materials, and that hardware wears out and gets replaced. Crawford's Atlas of AI starts with this extraction. Google counts the carbon from making its chips, but nobody publishes the minerals behind one answer.",
  reference:
    "For context: Google's figure for the median Gemini Apps text prompt in May 2025 (0.24 Wh, 0.26 mL of cooling water). This is a different model and workload from yours, so it isn't what this answer cost.",
};
