/**
 * Source registry. Owner: agent 4 (research). PROVISIONAL until verified.
 * Every receipt line's sourceIds must resolve here.
 */
import type { Source } from "@/lib/types";

export const SOURCES: Source[] = [
  {
    id: "google-2025-gemini-footprint",
    short: "Google (2025)",
    title: "Measuring the environmental impact of delivering AI at Google Scale",
    authors: "Elsworth, C. et al. (Google)",
    year: 2025,
    publisher: "Google / arXiv",
    url: "https://arxiv.org/abs/2508.15734",
    type: "primary_disclosure",
    supports: "PROVISIONAL — per-prompt energy and on-site water for a median Gemini Apps text prompt.",
    verified: false,
  },
];

export function getSource(id: string): Source | undefined {
  return SOURCES.find((s) => s.id === id);
}
