"use client";

import { useReducedMotion } from "motion/react";
import Link from "next/link";
import { type RefObject, useEffect, useRef, useState } from "react";
import TownCta from "@/components/shell/TownCta";
import { DEFAULT_MAX_INPUT_CHARS, DEFAULT_MODEL } from "@/lib/server/config";
import { ARCHIVE_DATE, EXAMPLE_ANSWER, EXAMPLE_QUESTION, exampleReceipt } from "@/lib/receipt/example";
import type { ChatResponse } from "@/lib/types";
import Composer from "./Composer";
import { CHAT_COPY } from "./copy";
import ExchangeCard, { type Entry } from "./ExchangeCard";
import { readSession, writeSession } from "@/lib/sessionState";

const STORE_KEY = "receipt.chat.v1";
const MAX_STORED = 20;

/** Only finished exchanges are restored; shape is checked so a stale or edited value can't break the page. */
function isStoredEntries(v: unknown): v is Entry[] {
  return (
    Array.isArray(v) &&
    v.length <= MAX_STORED &&
    v.every(
      (e) =>
        e &&
        typeof e === "object" &&
        typeof e.key === "string" &&
        typeof e.question === "string" &&
        ((e.status === "done" && typeof e.answer === "string" && e.receipt && Array.isArray(e.receipt.lines)) ||
          (e.status === "error" && typeof e.message === "string" && typeof e.error === "string")),
    )
  );
}

/** Client-side cap slightly above the server timeout so the server's answer wins. */
const CLIENT_TIMEOUT_MS = 30_000;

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
    return { ok: false, error: "upstream_error", message: CHAT_COPY.badReply };
  } catch {
    if (controller.signal.aborted) return { ok: false, error: "timeout", message: CHAT_COPY.clientTimeout };
    return { ok: false, error: "upstream_error", message: CHAT_COPY.noConnection };
  } finally {
    clearTimeout(timer);
  }
}

const SCROLL_KEYS = new Set(["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", " "]);

/**
 * Follow the newest exchange only while the user hasn't scrolled on their own since asking.
 * Any wheel, touch drag, or scroll key during the wait hands control back to them.
 */
function useStopFollowingOnUserScroll(follow: RefObject<boolean>) {
  useEffect(() => {
    const stop = () => {
      follow.current = false;
    };
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === "TEXTAREA" || t.tagName === "INPUT")) return;
      if (SCROLL_KEYS.has(e.key)) stop();
    };
    window.addEventListener("wheel", stop, { passive: true });
    window.addEventListener("touchmove", stop, { passive: true });
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("wheel", stop);
      window.removeEventListener("touchmove", stop);
      window.removeEventListener("keydown", onKey);
    };
  }, [follow]);
}

/** Archived Ask page: a plain notice and the labeled example receipt, no composer. */
function ArchivedChat() {
  const entry: Entry = {
    key: "archive-example",
    question: EXAMPLE_QUESTION,
    status: "done",
    answer: EXAMPLE_ANSWER,
    receipt: exampleReceipt(DEFAULT_MODEL, ARCHIVE_DATE),
  };
  return (
    <div className="flex flex-col gap-8">
      <section aria-labelledby="archive-title" className="rounded-card bg-card px-4 py-4 shadow-sm ring-1 ring-line sm:px-5">
        <h2 id="archive-title" className="text-headline">
          {CHAT_COPY.archiveTitle}
        </h2>
        <p className="mt-1 text-body text-muted">{CHAT_COPY.archiveBody}</p>
        <p className="mt-2 text-body text-muted">
          {CHAT_COPY.archiveStillWorks}{" "}
          <Link href="/town" className="font-semibold text-accent underline-offset-2 hover:underline">
            The town
          </Link>{" "}
          and{" "}
          <Link href="/sources" className="font-semibold text-accent underline-offset-2 hover:underline">
            How we know
          </Link>
          .
        </p>
      </section>
      <ExchangeCard entry={entry} onShowExample={() => {}} footer={<TownCta />} />
    </div>
  );
}

export default function ChatPanel({ live = true }: { live?: boolean }) {
  return live ? <LiveChat /> : <ArchivedChat />;
}

function LiveChat() {
  const [entries, setEntries] = useState<Entry[]>([]);
  const [input, setInput] = useState("");
  const [pending, setPending] = useState(false);
  const [maxChars, setMaxChars] = useState(DEFAULT_MAX_INPUT_CHARS);
  const newestRef = useRef<HTMLElement>(null);
  const inFlight = useRef(false);
  const restored = useRef(false);

  // Restore this tab's conversation after mount (keeps server and client HTML identical).
  useEffect(() => {
    const saved = readSession(STORE_KEY, isStoredEntries);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time restore from sessionStorage
    if (saved?.length) setEntries(saved);
    restored.current = true;
  }, []);

  useEffect(() => {
    if (!restored.current) return;
    writeSession(STORE_KEY, entries.filter((e) => e.status !== "pending").slice(0, MAX_STORED));
  }, [entries]);
  const follow = useRef(false);
  useStopFollowingOnUserScroll(follow);
  const reduce = useReducedMotion();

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

  // Scroll when the newest exchange appears or finishes, unless the user has taken over.
  const newest = entries[0];
  const newestState = newest ? `${newest.key}:${newest.status}` : "";
  useEffect(() => {
    if (!newestState || !follow.current) return;
    const el = newestRef.current;
    if (!el) return;
    const settled = !newestState.endsWith(":pending");
    el.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: settled ? "start" : "nearest" });
    if (settled) follow.current = false;
  }, [newestState, follow, reduce]);

  async function submit(text: string) {
    const question = text.trim();
    if (!question || question.length > maxChars || inFlight.current) return;
    inFlight.current = true;
    follow.current = true;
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
    follow.current = true;
    setEntries((prev) => [
      { key, question: EXAMPLE_QUESTION, status: "done", answer: EXAMPLE_ANSWER, receipt: exampleReceipt(DEFAULT_MODEL) },
      ...prev,
    ]);
  }

  const latestReceiptKey = entries.find((e) => e.status === "done")?.key;

  return (
    <div className="flex flex-col gap-8">
      <Composer value={input} onChange={setInput} onSubmit={(t) => void submit(t)} pending={pending} maxChars={maxChars} />
      {entries.map((e, i) => (
        <ExchangeCard
          key={e.key}
          ref={i === 0 ? newestRef : undefined}
          entry={e}
          onShowExample={showExample}
          footer={e.key === latestReceiptKey ? <TownCta /> : undefined}
        />
      ))}
    </div>
  );
}
