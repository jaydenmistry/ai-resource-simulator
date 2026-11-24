"use client";

import { animate, useReducedMotion } from "motion/react";
import { useLayoutEffect, useRef } from "react";
import { springs } from "@/lib/motion";
import { formatNumber } from "./format";

/**
 * A number that counts up from 0 on mount, on springs.default.
 * The markup always contains the final value (server render, no-JS, screen readers);
 * the animation only rewrites the visible text, frame by frame, before first paint.
 * Reduced motion: the final value, immediately.
 */
export default function CountUp({ value, animateOnMount = true }: { value: number; animateOnMount?: boolean }) {
  const ref = useRef<HTMLSpanElement>(null);
  const reduce = useReducedMotion();
  const final = formatNumber(value);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || reduce || !animateOnMount || value === 0) return;
    el.textContent = formatNumber(0);
    const controls = animate(0, value, {
      ...springs.default,
      onUpdate: (v) => {
        el.textContent = formatNumber(v);
      },
      onComplete: () => {
        el.textContent = formatNumber(value);
      },
    });
    return () => {
      controls.stop();
      el.textContent = formatNumber(value);
    };
    // Only on mount: a receipt's numbers never change after it prints.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <>
      <span ref={ref} aria-hidden className="tabular-nums">
        {final}
      </span>
      <span className="sr-only">{final}</span>
    </>
  );
}
