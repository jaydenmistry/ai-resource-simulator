/**
 * Strings for the Ask page. Redesign copy comes from agent 4's UI_COPY; the rest are
 * the chat's existing strings (some are accessibility hooks the e2e tests rely on).
 */
import { UI_COPY } from "@/content/ui";

export const RECEIPT_COPY = UI_COPY.receipt;

export const CHAT_COPY = {
  /** Textbox label. e2e hook: keep exact. */
  inputLabel: "Ask the chatbot anything",
  placeholder: "Type a question…",
  /** Send button accessible name. e2e hook: keep exact. */
  send: "Ask",
  starters: [
    "Why is the sky blue?",
    "Give me a quick dinner idea with rice and beans.",
    "How much water did you just use?",
    "Explain photosynthesis to a ten-year-old.",
  ],
  startersLabel: "Starter questions",
  errorTitle: "Couldn't get a live answer",
  retryIn: (s: number) =>
    s <= 1
      ? "Try again in a second."
      : s >= 90
        ? `Try again in about ${Math.round(s / 60)} minutes.`
        : `Try again in about ${s} seconds.`,
  /** e2e hook: keep exact. */
  showExample: "Show an example receipt",
  exampleQuestion: "Example question",
  exampleAnswer: "Example answer, written in advance (not live)",
  badReply: "The server sent an unexpected reply. Please try again.",
  noConnection: "Couldn't reach the server. Check the connection and try again.",
  clientTimeout: "The AI took too long to answer. Please try again.",
  /** Shown instead of the composer when the server has no API key (the project is archived). */
  archiveTitle: "Live answers are turned off",
  archiveBody:
    "This chatbot was live for a class presentation in AI for Humans (ARTI 2130, Fall 2026), and it's turned off now. Below is an example of the receipt every answer came with, worked out the same way a live one was.",
  archiveStillWorks: "Still working:",
} as const;
