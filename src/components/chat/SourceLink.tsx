"use client";

import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useId, useRef, useState } from "react";
import { getSource } from "@/content/sources";
import { reducedFade, springs } from "@/lib/motion";
import { useMediaQuery } from "./useMediaQuery";

const HOVER_QUERY = "(hover: hover) and (pointer: fine)";
/** Hover intent: long enough that sweeping across the receipt doesn't flash previews. */
const OPEN_DELAY_MS = 250;
const CLOSE_DELAY_MS = 80;

/**
 * Receipt source link (always /sources#<id>). On devices with a fine hover pointer it
 * also shows a small preview anchored to the link (scales from the link's top-left):
 * the source's short title and what it's used for. Touch devices just follow the link.
 */
export default function SourceLink({ id }: { id: string }) {
  const source = getSource(id);
  const canHover = useMediaQuery(HOVER_QUERY);
  const reduce = useReducedMotion();
  const [open, setOpen] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const previewId = useId();

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  function schedule(next: boolean) {
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setOpen(next), next ? OPEN_DELAY_MS : CLOSE_DELAY_MS);
  }

  const show = open && canHover && !!source;
  const handlers = canHover && source
    ? {
        onPointerEnter: () => schedule(true),
        onPointerLeave: () => schedule(false),
        onFocus: () => schedule(true),
        onBlur: () => schedule(false),
      }
    : {};

  return (
    <span className="relative inline-block" {...handlers}>
      <Link
        href={`/sources#${id}`}
        aria-describedby={show ? previewId : undefined}
        onKeyDown={(e) => e.key === "Escape" && setOpen(false)}
        className="text-accent underline underline-offset-2"
      >
        {source?.short ?? id}
      </Link>
      <AnimatePresence>
        {show && (
          <motion.span
            id={previewId}
            role="tooltip"
            className="pointer-events-none absolute top-full left-0 z-20 mt-1.5 block w-72 max-w-[80vw] origin-top-left rounded-control bg-card p-3 font-sans text-footnote text-ink shadow-lg ring-1 ring-line"
            initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.92 }}
            animate={reduce ? { opacity: 1 } : { opacity: 1, scale: 1 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.92 }}
            transition={reduce ? reducedFade : springs.default}
          >
            <span className="block text-callout font-semibold">{source.title}</span>
            <span className="mt-0.5 block text-muted">
              {source.authors} · {source.year}
            </span>
            <span className="mt-1.5 block">
              <span className="text-eyebrow text-muted uppercase">Used for </span>
              {source.supports}
            </span>
          </motion.span>
        )}
      </AnimatePresence>
    </span>
  );
}
