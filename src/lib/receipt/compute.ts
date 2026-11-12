import { METHODOLOGY_VERSION } from "@/content/methodology";
import type { Receipt, TokenUsage } from "@/lib/types";
import { buildLines } from "./lines";

export interface ReceiptInput {
  usage: TokenUsage | null;
  model: string;
  isExample?: boolean;
  now?: Date;
}

/** Build a receipt in application code. The language model never supplies these numbers. */
export function computeReceipt({ usage, model, isExample = false, now = new Date() }: ReceiptInput): Receipt {
  return {
    model,
    isExample,
    usage,
    lines: buildLines(usage),
    methodologyVersion: METHODOLOGY_VERSION,
    generatedAt: now.toISOString(),
  };
}
