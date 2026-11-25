"use client";

import { useEffect, useRef, useState } from "react";
import {
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
  type AnimationPlaybackControls,
} from "motion/react";
import { UI_COPY } from "@/content/ui";
import { nearest, project, reducedFade, releaseVelocity, rubberband, springs } from "@/lib/motion";
import type { Allocation, GroupDiff } from "@/lib/town/model";
import ChangeList from "./ChangeList";
import LastMove from "./LastMove";

type Detent = "peek" | "half" | "full";

/** Peek height in px: the grabber, the header row, and one line of the last move. */
const PEEK = 92;
/** Sheet height as a share of the viewport when fully open. */
const FULL_SHARE = 0.88;
const HALF_SHARE = 0.5;
/** Pointer travel before a press on the header counts as a drag, not a tap. */
const SLOP = 6;

/**
 * Phone-only "What changed" bottom sheet with three detents (peek, half, full).
 * The header drags 1:1, release projects momentum to pick a detent and hands its velocity to
 * the spring, it rubber-bands past the ends, and it can be grabbed mid-animation.
 * The header button toggles peek and full for keyboard users.
 */
export default function ChangeSheet({
  diffs,
  allocation,
  lastMove,
  left,
}: {
  diffs: GroupDiff[];
  allocation: Allocation;
  lastMove: GroupDiff | null;
  left: number;
}) {
  const reduced = useReducedMotion() ?? false;
  /** Offset from the peek position, px. 0 = peek, negative = pulled up. */
  const y = useMotionValue(0);
  const [vh, setVh] = useState(0);
  const [detent, setDetent] = useState<Detent>("peek");
  const detentRef = useRef<Detent>("peek");
  const anim = useRef<AnimationPlaybackControls | null>(null);
  const drag = useRef<{ id: number; startY: number; start: number; moved: boolean; samples: { t: number; x: number }[] } | null>(null);
  const suppressClick = useRef(false);

  const offsets = (h: number): Record<Detent, number> => ({
    peek: 0,
    half: -(h * HALF_SHARE - PEEK),
    full: -(h * FULL_SHARE - PEEK),
  });
  const pos = offsets(vh || 800);

  const scrim = useTransform(y, (v) => {
    const range = pos.half - pos.full;
    return range > 0 ? Math.min(1, Math.max(0, (pos.half - v) / range)) : 0;
  });

  function settle(to: Detent, velocity = 0) {
    anim.current?.stop();
    setDetent(to);
    detentRef.current = to;
    const target = offsets(window.innerHeight)[to];
    anim.current = animate(y, target, reduced ? reducedFade : { ...springs.sheet, velocity });
  }

  // Track the viewport height; keep the sheet on its detent when it changes (rotation, URL bar).
  useEffect(() => {
    const measure = () => {
      setVh(window.innerHeight);
      anim.current?.stop();
      y.set(offsets(window.innerHeight)[detentRef.current]);
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
    // offsets is pure; y is a stable motion value.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (detent !== "full") return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && settle("peek");
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  function onPointerDown(e: React.PointerEvent<HTMLDivElement>) {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    anim.current?.stop(); // grab it mid-flight
    // Capture right away, except on the header button: a plain tap there must still reach it as a click.
    if (!(e.target as Element).closest("button")) e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { id: e.pointerId, startY: e.clientY, start: y.get(), moved: false, samples: [{ t: e.timeStamp, x: e.clientY }] };
  }

  function onPointerMove(e: React.PointerEvent<HTMLDivElement>) {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const dy = e.clientY - d.startY;
    if (!d.moved && Math.abs(dy) < SLOP) return;
    if (!d.moved && !e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.setPointerCapture(e.pointerId);
    d.moved = true;
    d.samples.push({ t: e.timeStamp, x: e.clientY });
    if (d.samples.length > 12) d.samples.shift();
    const raw = d.start + dy;
    const { full } = offsets(window.innerHeight);
    const dim = window.innerHeight / 2;
    y.set(raw > 0 ? rubberband(raw, dim) : raw < full ? full + rubberband(raw - full, dim) : raw);
  }

  function onPointerUp(e: React.PointerEvent<HTMLDivElement>, cancelled = false) {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    if (e.currentTarget.hasPointerCapture(d.id)) e.currentTarget.releasePointerCapture(d.id);
    if (!d.moved) {
      // A tap: the button's click handles it. If it was caught mid-flight, finish the trip.
      if (cancelled || !(e.target as Element).closest("button")) settle(detentRef.current);
      return;
    }
    suppressClick.current = true;
    const v = cancelled ? 0 : releaseVelocity(d.samples);
    const o = offsets(window.innerHeight);
    const projected = y.get() + project(v);
    const target = nearest(projected, [o.peek, o.half, o.full]);
    const to = (Object.keys(o) as Detent[]).find((k) => o[k] === target) ?? "peek";
    settle(to, v);
  }

  function toggle() {
    if (suppressClick.current) {
      suppressClick.current = false;
      return;
    }
    settle(detent === "full" ? "peek" : "full");
  }

  const open = detent !== "peek";

  return (
    <>
      <motion.div
        aria-hidden
        onClick={() => settle("peek")}
        className={`fixed inset-0 z-30 bg-scrim lg:hidden ${detent === "full" ? "" : "pointer-events-none"}`}
        style={{ opacity: scrim }}
      />
      <motion.section
        aria-labelledby="town-sheet-title"
        className="fixed inset-x-0 z-40 flex flex-col rounded-t-sheet material-sheet lg:hidden"
        style={{ y, top: `calc(100dvh - ${PEEK}px)`, height: `${FULL_SHARE * 100}dvh` }}
      >
        <div
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={(e) => onPointerUp(e)}
          onPointerCancel={(e) => onPointerUp(e, true)}
          className="shrink-0 cursor-grab touch-none select-none px-4 pb-2 pt-2 active:cursor-grabbing"
        >
          <div aria-hidden className="mx-auto h-1.5 w-10 rounded-full bg-muted/40" />
          <div className="mt-1 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={toggle}
              aria-expanded={open}
              className="pressable flex min-h-11 items-center gap-1.5 text-left font-semibold"
            >
              <motion.span
                aria-hidden
                animate={{ rotate: open ? 180 : 0 }}
                transition={reduced ? reducedFade : springs.default}
                className="inline-block"
              >
                <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <path d="M3 10l5-5 5 5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </motion.span>
              {open ? UI_COPY.town.sheetCollapse : UI_COPY.town.sheetExpand}
            </button>
            <span className={`text-lg font-bold tabular-nums ${left > 0 ? "text-warn" : "text-ink"}`}>
              {UI_COPY.town.budgetLeft(left)}
            </span>
          </div>
          {lastMove ? (
            <LastMove move={lastMove} allocation={allocation} className="truncate text-footnote" />
          ) : (
            <p className="truncate text-footnote text-muted">{UI_COPY.town.sheetPeekHint}</p>
          )}
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-8 pt-1">
          <ChangeList
            diffs={diffs}
            allocation={allocation}
            lastMoveId={lastMove?.id ?? null}
            titleId="town-sheet-title"
            titleHidden
          />
        </div>
      </motion.section>
    </>
  );
}
