/**
 * Motion tokens and gesture math shared by every animated component. Owner: agent 1.
 * Based on Apple's fluid-interface guidance (docs/REDESIGN.md §2.4): critically damped
 * springs by default, a little bounce only after a gesture that carried momentum.
 *
 * Apple "response" maps to Motion's `visualDuration` (seconds until it visually arrives);
 * Apple damping 1.0 maps to `bounce: 0`, damping ~0.8 to `bounce: 0.2`.
 */
import type { Transition } from "motion/react";

export const springs = {
  /** Meters, counters, layout shifts, receipt print. Damping 1.0, response 0.35. */
  default: { type: "spring", bounce: 0, visualDuration: 0.35 },
  /** Larger repositioning, e.g. budget bar segments. Damping 1.0, response 0.4. */
  move: { type: "spring", bounce: 0, visualDuration: 0.4 },
  /** Sheet settling after a flick. Damping 0.8, response 0.3. */
  sheet: { type: "spring", bounce: 0.2, visualDuration: 0.3 },
  /** A thrown slider thumb settling on a step. Damping 0.8, response 0.35. */
  snap: { type: "spring", bounce: 0.2, visualDuration: 0.35 },
} as const satisfies Record<string, Transition>;

/** What to use instead of a spring when the user prefers reduced motion: a short cross-fade. */
export const reducedFade = { type: "tween", ease: "easeOut", duration: 0.15 } as const satisfies Transition;

/**
 * Distance a flick travels before coming to rest, in px, given release velocity in px/s.
 * Apple's projection from "Designing Fluid Interfaces": exponential decay, not v²/2a.
 * decelerationRate 0.998 feels like a normal scroll; 0.99 is snappier.
 */
export function project(velocity: number, decelerationRate = 0.998): number {
  return ((velocity / 1000) * decelerationRate) / (1 - decelerationRate);
}

/**
 * Rubber-band resistance past a boundary: the further past, the less the element follows.
 * Returns the displayed overshoot for a raw overshoot; it approaches `dimension` but never reaches it.
 */
export function rubberband(overshoot: number, dimension: number, constant = 0.55): number {
  if (dimension <= 0) return 0;
  const sign = Math.sign(overshoot);
  const o = Math.abs(overshoot);
  return (sign * (o * dimension * constant)) / (dimension + constant * o);
}

/** Pick the snap point nearest to `value`. */
export function nearest(value: number, points: readonly number[]): number {
  let best = points[0] ?? value;
  for (const p of points) if (Math.abs(p - value) < Math.abs(best - value)) best = p;
  return best;
}

/**
 * Release velocity (px/s) from a short history of pointer samples, using the samples in the
 * last ~100ms so a pause before release reads as "not thrown".
 */
export function releaseVelocity(samples: readonly { t: number; x: number }[], windowMs = 100): number {
  if (samples.length < 2) return 0;
  const last = samples[samples.length - 1];
  let first = last;
  for (let i = samples.length - 1; i >= 0; i--) {
    if (last.t - samples[i].t > windowMs) break;
    first = samples[i];
  }
  const dt = last.t - first.t;
  return dt > 0 ? ((last.x - first.x) / dt) * 1000 : 0;
}
