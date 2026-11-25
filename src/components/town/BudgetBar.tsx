"use client";

import { ViewTransition, useEffect } from "react";
import { AnimatePresence, motion, useAnimate, useReducedMotion } from "motion/react";
import { UI_COPY } from "@/content/ui";
import { reducedFade, springs } from "@/lib/motion";
import { COPY, GROUPS } from "@/lib/town/scenario";
import type { Allocation, Wall } from "@/lib/town/model";
import { GROUP_TONE } from "./tone";

const WALL_TEXT: Record<Exclude<Wall, null>, string> = {
  budget: UI_COPY.town.wallCaution,
  full: COPY.blockedFull,
  empty: COPY.blockedEmpty,
};

/**
 * One bar of 100 credits split into the four groups plus a hatched "unspent" stretch,
 * with "N of 100 left" and Reset at its trailing end. Sticky chrome over the page.
 */
export default function BudgetBar({
  allocation,
  left,
  wall,
  pulseKey,
  hint,
  reasonId,
  onReset,
}: {
  allocation: Allocation;
  left: number;
  wall: Wall;
  /** Bumped each time the user hits a wall: the "left" number pulses. */
  pulseKey: number;
  /** Shown in the status line when there's no caution to show. */
  hint: string | null;
  reasonId: string;
  onReset: () => void;
}) {
  const reduced = useReducedMotion() ?? false;
  const segment = reduced ? reducedFade : springs.move;
  const [scope, animate] = useAnimate<HTMLSpanElement>();

  useEffect(() => {
    if (pulseKey === 0 || !scope.current) return;
    if (reduced) {
      animate(scope.current, { opacity: [0.5, 1] }, reducedFade);
    } else {
      animate(scope.current, { scale: [1.04, 1] }, springs.default);
    }
  }, [pulseKey, reduced, animate, scope]);

  const status = wall ? WALL_TEXT[wall] : hint;

  return (
    <div className="sticky top-[var(--header-h,0px)] z-30 -mx-4 mb-4 px-4 py-2 material-chrome sm:mx-0 sm:rounded-2xl sm:border sm:border-line">
      <div className="flex items-center gap-3">
        <ViewTransition name="budget-bar">
          <div
            role="img"
            aria-label={`${UI_COPY.town.budgetBarLabel}: ${GROUPS.map((g) => `${g.name} ${allocation[g.id]}`).join(", ")}, ${UI_COPY.town.unspentLabel} ${left}`}
            className="flex h-9 min-w-0 flex-1 overflow-hidden rounded-lg bg-card ring-1 ring-line"
          >
            {GROUPS.map((g) => (
              <motion.div
                key={g.id}
                initial={false}
                animate={{ flexGrow: allocation[g.id] }}
                transition={segment}
                className={`flex basis-0 items-center justify-center gap-1 overflow-hidden whitespace-nowrap text-sm font-semibold text-accent-ink tabular-nums ${GROUP_TONE[g.id].bg} [&+&]:border-l-2 [&+&]:border-card`}
              >
                {allocation[g.id] >= 10 && (
                  <>
                    <span aria-hidden>{g.icon}</span>
                    {allocation[g.id]}
                  </>
                )}
              </motion.div>
            ))}
            <motion.div
              initial={false}
              animate={{ flexGrow: left }}
              transition={segment}
              className="basis-0 overflow-hidden"
              style={{
                backgroundImage:
                  "repeating-linear-gradient(135deg, var(--line) 0 2px, transparent 2px 8px)",
              }}
              title={UI_COPY.town.unspentLabel}
            />
          </div>
        </ViewTransition>

        <p className="shrink-0 whitespace-nowrap">
          <span
            ref={scope}
            className={`inline-block text-2xl font-bold tabular-nums sm:text-3xl ${left > 0 ? "text-warn" : "text-ink"}`}
          >
            {UI_COPY.town.budgetLeft(left)}
          </span>
        </p>
        <button
          type="button"
          onClick={onReset}
          aria-label={COPY.resetLabel}
          className="pressable min-h-11 shrink-0 rounded-lg px-2 text-sm font-semibold text-accent hover:underline"
        >
          {COPY.reset}
        </button>
      </div>

      <div className="relative mt-1 min-h-5 text-sm font-medium" aria-live="polite">
        <AnimatePresence mode="wait" initial={false}>
          {status && (
            <motion.p
              key={status}
              initial={{ opacity: 0, y: reduced ? 0 : -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={reduced ? reducedFade : springs.default}
              className={wall ? "text-warn" : "text-muted"}
            >
              {wall && <span aria-hidden>⚠ </span>}
              {status}
            </motion.p>
          )}
        </AnimatePresence>
        <span id={reasonId} className="sr-only">
          {left > 0 ? COPY.unspent(left) : COPY.allSpent}
        </span>
      </div>
    </div>
  );
}
