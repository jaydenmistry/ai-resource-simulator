/**
 * Offline example shown only when the user clicks "Show an example receipt"
 * after a live failure. Clearly labeled; computed with the same function.
 */
import type { Receipt, TokenUsage } from "@/lib/types";
import { computeReceipt } from "./compute";

export const EXAMPLE_QUESTION = "Why do data centers need so much water?";

export const EXAMPLE_ANSWER =
  "Data centers pack thousands of computer chips into one building, and those chips turn almost all of the electricity they use into heat. To keep them from overheating, many facilities cool the air or the equipment with water, often letting some of it evaporate in cooling towers, which is the most energy-efficient way to shed heat in a hot climate. There is also a hidden share: the power plants that make the electricity, especially gas, coal and nuclear plants, use large amounts of water for their own cooling. So a data center's water footprint includes both the water used on site and the water used to generate its power.";

/** Fixed usage figures for the example (a typical short answer from the live model). */
export const EXAMPLE_USAGE: TokenUsage = { promptTokens: 18, outputTokens: 128, totalTokens: 146 };

export function exampleReceipt(model: string, now = new Date()): Receipt {
  return computeReceipt({ usage: EXAMPLE_USAGE, model, isExample: true, now });
}
