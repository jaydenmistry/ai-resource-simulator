/**
 * UI copy for the redesign (docs/REDESIGN.md). Owner: agent 4.
 * Written in Jayden's voice: no em dashes, contractions, plain verbs.
 * Components should read strings from here instead of hard-coding them.
 * Town strings that tests depend on stay in COPY (src/lib/town/scenario.ts).
 */
import { BUDGET, COPY, STEP } from "@/lib/town/scenario";

export const UI_COPY = {
  receipt: {
    /** Totals-row tiles. `caption` is the tile title; `detail` is the small line under the value. */
    tiles: {
      tokens: { caption: "Tokens", detail: "Counted by Google for this answer" },
      energy: { caption: "Electricity", detail: "Our estimate" },
      water: { caption: "Water", detail: "Cooling plus power plants" },
      minerals: { caption: "Minerals", detail: "No number" },
    },
    /** One-liner shown in the Minerals tile in place of a value. */
    mineralsLine: "Nobody can put a number on one answer, but it ran on chips made from mined materials.",
    /** Comparisons under the Electricity and Water values. */
    tvComparison: (seconds: string) =>
      Number(seconds) < 1 ? "Less than a second of TV" : seconds === "1" ? "About 1 second of TV" : `About ${seconds} seconds of TV`,
    dropsComparison: (drops: string) =>
      Number(drops) < 1 ? "Less than one drop" : drops === "1" ? "About 1 drop" : `About ${drops} drops`,
    /** "Show the math" disclosure button. */
    mathClosed: "Show the math",
    mathOpen: "Hide the math",
    /** Diagonal watermark on example receipts. */
    exampleWatermark: "EXAMPLE",
    /** Pending answer bubble. */
    pending: "Asking Gemini…",
    /** Character hint, shown only within 100 characters of the limit. */
    charsLeft: (left: number) => (left === 1 ? "1 character left" : `${left} characters left`),
    charsOver: (over: number) =>
      over === 1 ? "1 character over the limit" : `${over} characters over the limit`,
  },

  townCta: {
    eyebrow: "Now imagine it's shared",
    title: "How would you split a town's computing budget?",
    subtitle: `In a made-up Georgia town, ${BUDGET} credits a day have to cover a hospital, a school, farms and everyone's chatbots.`,
  },

  town: {
    budgetBarLabel: `Today's ${BUDGET} credits`,
    budgetLeft: (left: number) => `${left} of ${BUDGET} left`,
    unspentLabel: "Unspent",
    /**
     * Slider aria-valuetext. `nextOff` is the label of the first use that's still off,
     * or undefined when everything in the group is funded.
     * e.g. "25 credits, Sepsis early warning off"
     */
    sliderValueText: (credits: number, nextOff?: string) =>
      nextOff ? `${credits} credits, ${nextOff} off` : `${credits} credits, everything funded`,
    /** Caution line when you push past the budget wall. Same wording as the button hint. */
    wallCaution: COPY.blockedBudget,
    /** Phone bottom sheet. The region name stays COPY.changesTitle for tests. */
    sheetTitle: COPY.changesTitle,
    sheetPeekHint: "Swipe up to see who gained and who lost",
    sheetExpand: "Show what changed",
    sheetCollapse: "Hide what changed",
    /** Shown once, above the groups. */
    dragHint: `Drag a bar, or use −${STEP} and +${STEP}`,
  },

  sources: {
    tocLabel: "On this page",
  },
} as const;
