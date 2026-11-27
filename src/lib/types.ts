/**
 * Shared contracts between the chat/receipt feature (agent 2), the evidence
 * content (agent 4), the town simulator (agent 3) and the app shell (agent 1).
 *
 * Owner: agent 1 (orchestrator). Ask before changing a field; adding optional
 * fields is fine if you tell the orchestrator in your report.
 */

/**
 * How a receipt number is known. The UI must render these visibly differently.
 *
 * - provider_reported:   came back from the Gemini API for THIS answer (e.g. token counts).
 * - published_reference: a figure someone published for a *different* model or workload
 *                        (e.g. Google's median Gemini Apps prompt). Shown as context, never
 *                        presented as this answer's measured cost.
 * - modelled_estimate:   computed in our code from provider usage + published references,
 *                        with stated assumptions. Always has a low/high range.
 * - qualitative:         we cannot defensibly quantify this per answer; we explain what we
 *                        do know instead (value is null).
 */
export type EvidenceKind =
  | "provider_reported"
  | "published_reference"
  | "modelled_estimate"
  | "qualitative";

export type ReceiptCategory = "usage" | "electricity" | "water" | "minerals";

export interface ReceiptLine {
  /** Stable id, e.g. "tokens", "energy", "water_onsite", "water_offsite", "minerals". */
  id: string;
  category: ReceiptCategory;
  /** Short label as printed on the receipt, e.g. "Water used for cooling (on-site)". */
  label: string;
  /** Central value. null when kind === "qualitative". */
  value: number | null;
  low?: number;
  high?: number;
  /** Display unit, e.g. "Wh", "mL", "tokens". Empty string for qualitative lines. */
  unit: string;
  kind: EvidenceKind;
  /** One or two plain-language sentences shown under the line. */
  note: string;
  /** Ids into SOURCES (src/content/sources.ts). Every non-provider line needs >= 1. */
  sourceIds: string[];
}

export interface TokenUsage {
  promptTokens: number;
  outputTokens: number;
  /** Gemini "thinking" tokens, if the model reports them. */
  thoughtsTokens?: number;
  totalTokens: number;
}

export interface Receipt {
  /** The model id the API actually reported (or the configured one for examples). */
  model: string;
  /** true for the clearly labeled offline example receipt. */
  isExample: boolean;
  usage: TokenUsage | null;
  lines: ReceiptLine[];
  /** Methodology version from src/content/methodology.ts. */
  methodologyVersion: string;
  /** ISO timestamp. */
  generatedAt: string;
}

/** POST /api/chat request body. */
export interface ChatRequest {
  message: string;
  /** Client-generated UUID; the server rejects a repeated id (duplicate submission). */
  requestId: string;
}

export type ChatErrorCode =
  | "missing_credentials"
  | "rate_limited"
  | "usage_cap_reached"
  | "quota_exhausted"
  | "timeout"
  | "invalid_input"
  | "duplicate"
  | "forbidden"
  | "upstream_error";

/** POST /api/chat response body. */
export type ChatResponse =
  | { ok: true; answer: string; receipt: Receipt }
  | {
      ok: false;
      error: ChatErrorCode;
      /** Plain-language message safe to show the audience. Never contains secrets. */
      message: string;
      /** Seconds until retry makes sense, when known. */
      retryAfter?: number;
    };

export type SourceType =
  | "primary_disclosure" // company / government data release or official report
  | "peer_reviewed"
  | "preprint"
  | "report" // NGO / lab / agency report
  | "news"
  | "course"; // course readings (Crawford, Shane, etc.)

export interface Source {
  id: string;
  /** Short citation as shown in the UI, e.g. "Google (2025)". */
  short: string;
  title: string;
  authors: string;
  year: number;
  publisher: string;
  url: string;
  type: SourceType;
  /** What this source supports in OUR app, in one sentence. */
  supports: string;
  /** Verification status recorded by the research agent. */
  verified: boolean;
  notes?: string;
}
