"use client";

import { motion, useReducedMotion } from "motion/react";
import { forwardRef, type ReactNode } from "react";
import { springs } from "@/lib/motion";
import type { ChatErrorCode, Receipt } from "@/lib/types";
import { CHAT_COPY, RECEIPT_COPY } from "./copy";
import ReceiptView from "./ReceiptView";

export type Entry =
  | { key: string; question: string; status: "pending" }
  | { key: string; question: string; status: "done"; answer: string; receipt: Receipt }
  | { key: string; question: string; status: "error"; error: ChatErrorCode; message: string; retryAfter?: number };

/** Errors where the live chat is unavailable, so offering the example makes sense. */
const OUTAGE: ChatErrorCode[] = ["missing_credentials", "quota_exhausted", "timeout", "upstream_error", "usage_cap_reached", "rate_limited"];

function Question({ text, example }: { text: string; example?: boolean }) {
  return (
    <div className="max-w-[90%] self-end rounded-2xl rounded-br-md bg-accent px-4 py-3 text-lg leading-snug text-accent-ink sm:max-w-[75%]">
      {example && <span className="mb-1 block text-xs font-bold tracking-wider uppercase opacity-85">{CHAT_COPY.exampleQuestion}</span>}
      {text}
    </div>
  );
}

function Answer({ children, example }: { children: ReactNode; example?: boolean }) {
  return (
    <div className="max-w-full self-start rounded-2xl rounded-bl-md bg-paper px-4 py-3 text-lg leading-relaxed whitespace-pre-line sm:max-w-[90%]">
      {example && <span className="mb-1 block text-xs font-bold tracking-wider text-warn uppercase">{CHAT_COPY.exampleAnswer}</span>}
      {children}
    </div>
  );
}

function Pending() {
  const reduce = useReducedMotion();
  return (
    <div role="status" className="self-start rounded-2xl rounded-bl-md bg-paper px-4 py-3 text-lg text-muted">
      {reduce ? (
        RECEIPT_COPY.pending
      ) : (
        <motion.span
          className="inline-block"
          animate={{ opacity: [1, 0.45, 1] }}
          transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}
        >
          {RECEIPT_COPY.pending}
        </motion.span>
      )}
    </div>
  );
}

function ErrorCard({ entry, onShowExample }: { entry: Extract<Entry, { status: "error" }>; onShowExample(): void }) {
  return (
    <div role="alert" className="self-stretch rounded-xl border-2 border-bad bg-card px-4 py-3 sm:max-w-[90%] sm:self-start">
      <p className="text-lg font-semibold text-bad">{CHAT_COPY.errorTitle}</p>
      <p className="mt-1 text-lg">{entry.message}</p>
      {entry.retryAfter !== undefined && entry.retryAfter < 3600 && <p className="mt-1 text-muted">{CHAT_COPY.retryIn(entry.retryAfter)}</p>}
      {OUTAGE.includes(entry.error) && (
        <button
          type="button"
          onClick={onShowExample}
          className="pressable mt-3 min-h-11 rounded-full px-5 py-2 font-semibold ring-2 ring-ink hover:bg-ink hover:text-paper"
        >
          {CHAT_COPY.showExample}
        </button>
      )}
    </div>
  );
}

export interface ExchangeCardProps {
  entry: Entry;
  onShowExample(): void;
  /** Rendered under the receipt (the town bridge on the most recent receipt). */
  footer?: ReactNode;
}

/** One exchange: question, then answer + receipt (or the pending state, or an inline error). */
const ExchangeCard = forwardRef<HTMLElement, ExchangeCardProps>(function ExchangeCard({ entry, onShowExample, footer }, ref) {
  const example = entry.status === "done" && entry.receipt.isExample;
  return (
    <motion.article
      ref={ref}
      layout="position"
      transition={springs.default}
      aria-busy={entry.status === "pending"}
      className="flex scroll-mt-20 flex-col gap-4 rounded-2xl bg-card p-3 shadow-sm ring-1 ring-line sm:p-5"
    >
      <Question text={entry.question} example={example} />
      {entry.status === "pending" && <Pending />}
      {entry.status === "error" && <ErrorCard entry={entry} onShowExample={onShowExample} />}
      {entry.status === "done" && (
        <>
          <Answer example={example}>{entry.answer}</Answer>
          <ReceiptView receipt={entry.receipt} />
          {footer}
        </>
      )}
    </motion.article>
  );
});

export default ExchangeCard;
