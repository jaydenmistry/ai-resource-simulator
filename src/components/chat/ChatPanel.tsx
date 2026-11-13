"use client";

import { useEffect, useRef, useState } from "react";
import TownCta from "@/components/shell/TownCta";
import { DEFAULT_MAX_INPUT_CHARS, DEFAULT_MODEL } from "@/lib/server/config";
import { EXAMPLE_ANSWER, EXAMPLE_QUESTION, exampleReceipt } from "@/lib/receipt/example";
import type { ChatErrorCode, ChatResponse, Receipt } from "@/lib/types";
import ReceiptView from "./ReceiptView";

const STARTERS = [
  "Why is the sky blue?",
  "Give me a quick dinner idea with rice and beans.",
  "How much water did you just use?",
  "Explain photosynthesis to a ten-year-old.",
];

/** Client-side cap slightly above the server timeout so the server's answer wins. */
const CLIENT_TIMEOUT_MS = 30_000;

type Entry =
  | { key: string; question: string; status: "pending" }
  | { key: string; question: string; status: "done"; answer: string; receipt: Receipt }
  | { key: string; question: string; status: "error"; error: ChatErrorCode; message: string; retryAfter?: number };

/** Errors where the live chat is unavailable, so offering the example makes sense. */
const OUTAGE: ChatErrorCode[] = ["missing_credentials", "quota_exhausted", "timeout", "upstream_error", "usage_cap_reached", "rate_limited"];

function newId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") return crypto.randomUUID();
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
}

async function ask(message: string, requestId: string): Promise<ChatResponse> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), CLIENT_TIMEOUT_MS);
  try {
    const res = await fetch("/api/chat", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ message, requestId }),
      signal: controller.signal,
    });
    const body = (await res.json().catch(() => null)) as ChatResponse | null;
    if (body && typeof body === "object" && "ok" in body) return body;
    return { ok: false, error: "upstream_error", message: "The server sent an unexpected reply. Please try again." };
  } catch {
    if (controller.signal.aborted) {
      return { ok: false, error: "timeout", message: "The AI took too long to answer. Please try again." };
    }
    return { ok: false, error: "upstream_error", message: "Couldn't reach the server. Check the connection and try again." };
  } finally {
    clearTimeout(timer);
  }
}

function QuestionBubble({ text, example }: { text: string; example?: boolean }) {
  return (
    <div className="self-end rounded-2xl rounded-br-sm bg-ink px-4 py-3 text-lg text-paper sm:max-w-[80%]">
      {example && <span className="mb-1 block text-xs font-bold tracking-wider uppercase opacity-80">Example question</span>}
      {text}
    </div>
  );
}

function AnswerBlock({ text, example }: { text: string; example?: boolean }) {
  return (
    <div className="rounded-2xl rounded-bl-sm border border-line bg-card px-4 py-3 text-lg leading-relaxed whitespace-pre-line sm:max-w-[90%]">
      {example && (
        <span className="mb-1 block text-xs font-bold tracking-wider text-warn uppercase">
          Example answer, written in advance (not live)
        </span>
      )}
      {text}
    </div>
  );
}

export default function ChatPanel() {
  const [entries, setEntries] = useState<Entry[]>([]);
  const [input, setInput] = useState("");
  const [pending, setPending] = useState(false);
  const [maxChars, setMaxChars] = useState(DEFAULT_MAX_INPUT_CHARS);
  const latestRef = useRef<HTMLDivElement>(null);
  const inFlight = useRef(false);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/chat")
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { maxInputChars?: number } | null) => {
        if (!cancelled && d && typeof d.maxInputChars === "number" && d.maxInputChars > 0) setMaxChars(d.maxInputChars);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const latestKey = entries[0]?.key;
  useEffect(() => {
    if (latestKey) latestRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [latestKey]);

  async function submit(text: string) {
    const question = text.trim();
    if (!question || question.length > maxChars || inFlight.current) return;
    inFlight.current = true;
    setPending(true);
    const key = newId();
    setEntries((prev) => [{ key, question, status: "pending" }, ...prev]);
    setInput("");
    const res = await ask(question, key);
    setEntries((prev) =>
      prev.map((e) =>
        e.key !== key
          ? e
          : res.ok
            ? { key, question, status: "done", answer: res.answer, receipt: res.receipt }
            : { key, question, status: "error", error: res.error, message: res.message, retryAfter: res.retryAfter },
      ),
    );
    inFlight.current = false;
    setPending(false);
  }

  function showExample() {
    const key = newId();
    setEntries((prev) => [
      { key, question: EXAMPLE_QUESTION, status: "done", answer: EXAMPLE_ANSWER, receipt: exampleReceipt(DEFAULT_MODEL) },
      ...prev,
    ]);
  }

  const tooLong = input.trim().length > maxChars;
  const canSend = !pending && input.trim().length > 0 && !tooLong;
  const latestReceiptKey = entries.find((e) => e.status === "done")?.key;

  return (
    <div className="flex flex-col gap-8">
      <form
        className="flex flex-col gap-3 rounded-lg border border-line bg-card p-4"
        onSubmit={(e) => {
          e.preventDefault();
          void submit(input);
        }}
      >
        <label htmlFor="chat-input" className="text-lg font-semibold">
          Ask the chatbot anything
        </label>
        <textarea
          id="chat-input"
          value={input}
          maxLength={maxChars}
          rows={2}
          disabled={pending}
          placeholder="Type a question…"
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault();
              if (canSend) void submit(input);
            }
          }}
          className="w-full resize-y rounded-md border border-line bg-paper px-3 py-2 text-lg text-ink placeholder:text-muted disabled:opacity-60"
        />
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className={`text-sm ${tooLong ? "text-bad" : "text-muted"}`} aria-live="polite">
            {input.length}/{maxChars}
          </span>
          <button
            type="submit"
            disabled={!canSend}
            className="rounded-md bg-accent px-6 py-2 text-lg font-semibold text-accent-ink hover:bg-ink disabled:cursor-not-allowed disabled:opacity-50"
          >
            {pending ? "Thinking…" : "Ask"}
          </button>
        </div>
        <div className="flex flex-wrap gap-2" aria-label="Starter questions">
          {STARTERS.map((s) => (
            <button
              key={s}
              type="button"
              disabled={pending}
              onClick={() => void submit(s)}
              className="rounded-full border border-line bg-paper px-3 py-1.5 text-left text-base text-ink hover:border-accent hover:text-accent disabled:opacity-50"
            >
              {s}
            </button>
          ))}
        </div>
      </form>

      {entries.map((e, i) => (
        <article
          key={e.key}
          ref={i === 0 ? latestRef : undefined}
          className="flex scroll-mt-4 flex-col gap-4"
          aria-busy={e.status === "pending"}
        >
          <QuestionBubble text={e.question} example={e.status === "done" && e.receipt.isExample} />
          {e.status === "pending" && (
            <div className="rounded-2xl border border-line bg-card px-4 py-3 text-lg text-muted" role="status">
              <span className="animate-pulse">Asking Gemini… then printing your receipt</span>
            </div>
          )}
          {e.status === "error" && (
            <div className="rounded-lg border-2 border-bad bg-card px-4 py-3" role="alert">
              <p className="text-lg font-semibold text-bad">{e.message}</p>
              {e.retryAfter !== undefined && e.retryAfter < 3600 && (
                <p className="mt-1 text-muted">Try again in about {e.retryAfter} seconds.</p>
              )}
              {OUTAGE.includes(e.error) && (
                <button
                  type="button"
                  onClick={showExample}
                  className="mt-3 rounded-md border-2 border-ink px-4 py-2 font-semibold hover:bg-ink hover:text-paper"
                >
                  Show an example receipt
                </button>
              )}
            </div>
          )}
          {e.status === "done" && (
            <>
              <AnswerBlock text={e.answer} example={e.receipt.isExample} />
              <ReceiptView receipt={e.receipt} />
              {e.key === latestReceiptKey && <TownCta />}
            </>
          )}
        </article>
      ))}
    </div>
  );
}
