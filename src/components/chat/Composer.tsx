"use client";

import { useLayoutEffect, useRef } from "react";
import { CHAT_COPY, RECEIPT_COPY } from "./copy";

const MAX_ROWS = 4;
/** Show the character hint only this close to the limit. */
const HINT_WITHIN = 100;

function SendIcon() {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 19V5M5 12l7-7 7 7" />
    </svg>
  );
}

function Progress() {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className="h-5 w-5 motion-safe:animate-spin">
      <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeOpacity={0.3} strokeWidth={3} />
      <path d="M21 12a9 9 0 0 0-9-9" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" />
    </svg>
  );
}

export interface ComposerProps {
  value: string;
  onChange(value: string): void;
  onSubmit(text: string): void;
  pending: boolean;
  maxChars: number;
}

/** Messages-style composer: auto-growing field (1–4 lines), send button inside at the trailing edge. */
export default function Composer({ value, onChange, onSubmit, pending, maxChars }: ComposerProps) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const len = value.trim().length;
  const over = value.length - maxChars;
  const tooLong = len > maxChars;
  const canSend = !pending && len > 0 && !tooLong;
  const showHint = value.length >= maxChars - HINT_WITHIN;

  // Auto-grow between 1 and MAX_ROWS lines.
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    const lh = parseFloat(getComputedStyle(el).lineHeight) || 28;
    const pad = parseFloat(getComputedStyle(el).paddingTop) + parseFloat(getComputedStyle(el).paddingBottom);
    el.style.height = `${Math.min(el.scrollHeight, lh * MAX_ROWS + pad)}px`;
    el.style.overflowY = el.scrollHeight > lh * MAX_ROWS + pad ? "auto" : "hidden";
  }, [value]);

  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        if (canSend) onSubmit(value);
      }}
    >
      <label htmlFor="chat-input" className="font-sans text-xl font-semibold tracking-tight">
        {CHAT_COPY.inputLabel}
      </label>
      <div className="flex items-end gap-2 rounded-3xl bg-card p-1.5 shadow-sm ring-1 ring-line focus-within:ring-2 focus-within:ring-accent">
        <textarea
          ref={ref}
          id="chat-input"
          value={value}
          maxLength={maxChars}
          rows={1}
          placeholder={CHAT_COPY.placeholder}
          aria-describedby={showHint ? "chat-input-hint" : undefined}
          aria-invalid={tooLong || undefined}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault();
              if (canSend) onSubmit(value);
            }
          }}
          className="min-h-11 flex-1 resize-none bg-transparent py-2 pl-3 text-lg leading-7 text-ink outline-none placeholder:text-muted"
        />
        <button
          type="submit"
          aria-label={CHAT_COPY.send}
          aria-busy={pending || undefined}
          disabled={!canSend}
          className="pressable flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-accent text-accent-ink hover:bg-ink disabled:cursor-not-allowed disabled:opacity-40 aria-busy:opacity-100"
        >
          {pending ? <Progress /> : <SendIcon />}
        </button>
      </div>
      {showHint && (
        <p id="chat-input-hint" aria-live="polite" className={`-mt-1 px-3 text-sm ${over > 0 || value.length >= maxChars ? "text-bad" : "text-muted"}`}>
          {over > 0 ? RECEIPT_COPY.charsOver(over) : RECEIPT_COPY.charsLeft(maxChars - value.length)}
        </p>
      )}
      <div
        aria-label={CHAT_COPY.startersLabel}
        role="group"
        className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0"
      >
        {CHAT_COPY.starters.map((s) => (
          <button
            key={s}
            type="button"
            disabled={pending}
            onClick={() => onSubmit(s)}
            className="pressable min-h-11 shrink-0 rounded-full bg-card px-4 py-2 text-left text-base whitespace-nowrap text-ink ring-1 ring-line hover:text-accent hover:ring-accent disabled:opacity-50 sm:whitespace-normal"
          >
            {s}
          </button>
        ))}
      </div>
    </form>
  );
}
