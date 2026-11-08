/**
 * Long-form explainer content for /sources ("How we know"). Owner: agent 4.
 * Each section renders as a heading + paragraphs. Keep plain language.
 */
export interface ExplainerSection {
  id: string;
  heading: string;
  paragraphs: string[];
  sourceIds?: string[];
}

export const EXPLAINER: ExplainerSection[] = [
  {
    id: "placeholder",
    heading: "PROVISIONAL",
    paragraphs: ["Agent 4 replaces this with the explainer."],
  },
];
