"use client";

import { useEffect, useRef, useState } from "react";
import {
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
  type AnimationPlaybackControls,
  type Transition,
} from "motion/react";
import { UI_COPY } from "@/content/ui";
import { project, reducedFade, releaseVelocity, rubberband, springs } from "@/lib/motion";
import { STEP, type TownGroup } from "@/lib/town/scenario";
import {
  groupDemand,
  maxCredits,
  nextUnlock,
  thresholds,
  wallFor,
  type Allocation,
  type Wall,
} from "@/lib/town/model";
import { GROUP_TONE } from "./tone";

/** Movement before a press becomes a horizontal drag (Apple's ~10px hysteresis). */
const HYSTERESIS = 10;
/** Half the thumb's 44px hit area, in px. */
const THUMB_HIT = 22;
/** Snappier deceleration for a slider than for a scroll view. */
const DECELERATION = 0.99;

interface Props {
  group: TownGroup;
  allocation: Allocation;
  labelledBy: string;
  /** `gestureStart` is true for the first change of a drag, a tap, or a key press. */
  onChange: (value: number, gestureStart: boolean) => void;
  /** Called when the user pushes into a wall (budget, full, or empty), and with null when they ease off. */
  onWall: (wall: Wall) => void;
}

interface DragState {
  pointerId: number;
  startX: number;
  startY: number;
  /** Credits under the pointer at press, adjusted for where on the thumb it was grabbed. */
  startPos: number;
  pressPos: number;
  onThumb: boolean;
  active: boolean;
  width: number;
  hi: number;
  raw: number;
  lastValue: number;
  changed: boolean;
  wall: Wall;
  samples: { t: number; x: number }[];
}

const snap = (v: number) => Math.round(v / STEP) * STEP;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/**
 * A credit slider with direct manipulation: 1:1 drag that keeps the grab offset, live snapping
 * to 5-credit steps, momentum projection on release, and rubber-band resistance at the walls.
 * Also a real role="slider" for keyboard and assistive tech.
 */
export default function CreditSlider({ group, allocation, labelledBy, onChange, onWall }: Props) {
  const demand = groupDemand(group);
  const value = allocation[group.id];
  const reduced = useReducedMotion() ?? false;
  const tone = GROUP_TONE[group.id];

  /** Displayed position in credits (float). Drives the thumb and fill every frame. */
  const pos = useMotionValue(value);
  const fillScale = useTransform(pos, (v) => clamp(v / demand, 0, 1.2));
  const thumbLeft = useTransform(pos, (v) => `${(v / demand) * 100}%`);

  const trackRef = useRef<HTMLDivElement>(null);
  const thumbRef = useRef<HTMLDivElement>(null);
  const drag = useRef<DragState | null>(null);
  const [dragging, setDragging] = useState(false);
  const anim = useRef<AnimationPlaybackControls | null>(null);
  /** The value a release animation is heading to, so the sync effect doesn't restart it. */
  const settlingTo = useRef<number | null>(null);
  const latest = useRef({ allocation, onChange, onWall });
  useEffect(() => {
    latest.current = { allocation, onChange, onWall };
  });

  function animateTo(target: number, transition: Transition, velocity = 0) {
    anim.current?.stop();
    anim.current = animate(pos, target, reduced ? reducedFade : { ...transition, velocity });
  }

  // Follow outside changes (steppers, reset, keyboard) from wherever the thumb is now.
  useEffect(() => {
    if (drag.current?.active) return;
    if (settlingTo.current === value) {
      settlingTo.current = null;
      return;
    }
    settlingTo.current = null;
    animateTo(value, springs.default);
    // animateTo only reads refs and `reduced`; re-running on value is the point.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  /** Raw credits → displayed credits, with rubber-band resistance past [0, hi]. */
  function resist(raw: number, hi: number, width: number) {
    const perPx = demand / width;
    const band = (over: number) => rubberband(over / perPx, width / 2) * perPx;
    if (raw > hi) return hi + band(raw - hi);
    if (raw < 0) return band(raw);
    return raw;
  }

  function emit(d: DragState, target: number) {
    if (target === d.lastValue) return;
    d.lastValue = target;
    latest.current.onChange(target, !d.changed);
    d.changed = true;
  }

  function onPointerDown(e: React.PointerEvent<HTMLDivElement>) {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    const track = trackRef.current;
    if (!track) return;
    const rect = track.getBoundingClientRect();
    if (rect.width <= 0) return;
    anim.current?.stop(); // grab it mid-flight: continue from where it is on screen
    settlingTo.current = null;
    const current = pos.get();
    const pressPos = ((e.clientX - rect.left) / rect.width) * demand;
    const onThumb = Math.abs(pressPos - current) * (rect.width / demand) <= THUMB_HIT;
    e.currentTarget.setPointerCapture(e.pointerId);
    if (e.pointerType === "mouse") e.preventDefault(); // no text selection while dragging
    thumbRef.current?.focus({ preventScroll: true });
    drag.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      startPos: onThumb ? current : clamp(pressPos, 0, demand),
      pressPos,
      onThumb,
      active: false,
      width: rect.width,
      hi: maxCredits(latest.current.allocation, group.id),
      raw: current,
      lastValue: value,
      changed: false,
      wall: null,
      samples: [{ t: e.timeStamp, x: e.clientX }],
    };
  }

  function onPointerMove(e: React.PointerEvent<HTMLDivElement>) {
    const d = drag.current;
    if (!d || e.pointerId !== d.pointerId) return;
    const dx = e.clientX - d.startX;
    const dy = e.clientY - d.startY;
    if (!d.active) {
      if (Math.abs(dy) > HYSTERESIS && Math.abs(dy) > Math.abs(dx)) {
        // Vertical intent: let the page scroll.
        release(e.currentTarget, d.pointerId);
        drag.current = null;
        return;
      }
      if (Math.abs(dx) <= HYSTERESIS) return;
      d.active = true;
      setDragging(true);
    }
    d.samples.push({ t: e.timeStamp, x: e.clientX });
    if (d.samples.length > 12) d.samples.shift();

    d.raw = d.startPos + (dx / d.width) * demand;
    pos.set(resist(d.raw, d.hi, d.width));
    emit(d, snap(clamp(d.raw, 0, d.hi)));

    const wall = wallFor(latest.current.allocation, group.id, d.raw);
    if (wall !== d.wall) {
      d.wall = wall;
      latest.current.onWall(wall);
    }
  }

  function finish(e: React.PointerEvent<HTMLDivElement>, cancelled: boolean) {
    const d = drag.current;
    if (!d || e.pointerId !== d.pointerId) return;
    drag.current = null;
    setDragging(false);
    release(e.currentTarget, d.pointerId);

    if (!d.active) {
      // A tap on the track (not the thumb) moves there.
      if (!cancelled && !d.onThumb) {
        const target = snap(clamp(d.pressPos, 0, d.hi));
        if (d.pressPos > d.hi) latest.current.onWall(wallFor(latest.current.allocation, group.id, d.pressPos));
        if (target !== value) {
          settlingTo.current = target;
          latest.current.onChange(target, true);
        }
        animateTo(target, springs.default);
      }
      return;
    }

    const perPx = demand / d.width;
    const velocityPx = cancelled ? 0 : releaseVelocity(d.samples);
    const projected = clamp(d.raw, 0, d.hi) + project(velocityPx, DECELERATION) * perPx;
    const target = clamp(snap(projected), 0, d.hi);
    emit(d, target);
    settlingTo.current = target === value ? null : target;
    animateTo(target, springs.snap, velocityPx * perPx);
    if (d.wall) latest.current.onWall(null);
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLDivElement>) {
    const hi = maxCredits(allocation, group.id);
    const keys: Record<string, number> = {
      ArrowRight: value + STEP,
      ArrowUp: value + STEP,
      ArrowLeft: value - STEP,
      ArrowDown: value - STEP,
      PageUp: value + 2 * STEP,
      PageDown: value - 2 * STEP,
      Home: 0,
      End: hi,
    };
    if (!(e.key in keys)) return;
    e.preventDefault();
    const wanted = keys[e.key];
    const wall = wallFor(allocation, group.id, wanted);
    if (wall) latest.current.onWall(wall);
    const target = clamp(wanted, 0, hi);
    if (target !== value) onChange(target, true);
  }

  const next = nextUnlock(group, value);
  const ticks = thresholds(group);

  return (
    <div className="select-none">
      <div
        ref={trackRef}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={(e) => finish(e, false)}
        onPointerCancel={(e) => finish(e, true)}
        className="relative h-11 cursor-pointer touch-pan-y"
      >
        {/* Track */}
        <div className="absolute inset-x-0 top-1/2 h-2 -translate-y-1/2 overflow-hidden rounded-full bg-fill">
          <motion.div
            className={`h-full w-full origin-left rounded-full ${tone.bg}`}
            style={{ scaleX: fillScale }}
          />
        </div>
        {/* Threshold ticks: the line each use switches on at */}
        {ticks.map(({ use, threshold }) => (
          <span
            key={use.id}
            aria-hidden
            className={`absolute top-1/2 h-4 w-0.5 -translate-x-1/2 -translate-y-1/2 rounded-full ${
              value >= threshold ? "bg-card" : "bg-muted"
            }`}
            style={{ left: `${(threshold / demand) * 100}%` }}
          />
        ))}
        {/* Thumb: drawn at 24px, hit area 44px */}
        <motion.div
          ref={thumbRef}
          role="slider"
          tabIndex={0}
          aria-labelledby={labelledBy}
          aria-valuemin={0}
          aria-valuemax={demand}
          aria-valuenow={value}
          aria-valuetext={UI_COPY.town.sliderValueText(value, next?.use.label)}
          onKeyDown={onKeyDown}
          className="absolute top-1/2 grid size-11 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full outline-none [&:focus-visible>span]:ring-3 [&:focus-visible>span]:ring-accent"
          style={{ left: thumbLeft }}
        >
          <span
            aria-hidden
            className={`size-6 rounded-full border-[3px] bg-card shadow-md transition-transform duration-100 ${tone.border} ${
              dragging ? "scale-110" : ""
            }`}
          />
        </motion.div>
      </div>

      {/* Use names under their stretch of the track (desktop only: there's room) */}
      <div aria-hidden className="relative -mt-1 hidden h-5 lg:block">
        {ticks.map(({ use, threshold }, i) => {
          const start = i === 0 ? 0 : ticks[i - 1].threshold;
          return (
            <span
              key={use.id}
              className={`absolute truncate pr-1 text-right text-footnote ${value >= threshold ? "text-ink" : "text-muted"}`}
              style={{ left: `${(start / demand) * 100}%`, width: `${((threshold - start) / demand) * 100}%` }}
              title={use.label}
            >
              {use.label}
            </span>
          );
        })}
      </div>
    </div>
  );
}

function release(el: Element, pointerId: number) {
  if (el.hasPointerCapture(pointerId)) el.releasePointerCapture(pointerId);
}
