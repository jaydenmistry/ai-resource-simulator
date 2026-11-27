/**
 * Process-wide guard state for /api/chat (single container, in-memory).
 * Everything here resets when the server restarts. Instances are rebuilt if
 * the configured limits change.
 */
import type { ChatConfig } from "./config";
import { RequestIdCache } from "./dedupe";
import { IpRateLimiter, SlidingWindowLimiter } from "./rateLimit";
import { DailyUsageCap } from "./usageCap";

/** Counts calls in flight; tryAcquire fails instead of queueing so a flood can't pile up. */
export class ConcurrencyGate {
  private active = 0;
  constructor(private readonly max: number) {}
  tryAcquire(): boolean {
    if (this.active >= this.max) return false;
    this.active += 1;
    return true;
  }
  release() {
    this.active = Math.max(0, this.active - 1);
  }
  get inFlight() {
    return this.active;
  }
}

export interface Guards {
  limiter: IpRateLimiter;
  global: SlidingWindowLimiter;
  gate: ConcurrencyGate;
  dedupe: RequestIdCache;
  cap: DailyUsageCap;
}

let current: { sig: string; guards: Guards } | null = null;

export function guardsFor(c: ChatConfig): Guards {
  const sig = [
    c.ratePerMinute,
    c.ratePerHour,
    c.globalRatePerMinute,
    c.maxConcurrent,
    c.duplicateTtlMs,
    c.dailyRequestCap,
    c.dailyTokenCap,
  ].join(":");
  if (!current || current.sig !== sig) {
    current = {
      sig,
      guards: {
        limiter: new IpRateLimiter(c.ratePerMinute, c.ratePerHour),
        global: new SlidingWindowLimiter(c.globalRatePerMinute, 60_000),
        gate: new ConcurrencyGate(c.maxConcurrent),
        dedupe: new RequestIdCache(c.duplicateTtlMs),
        cap: new DailyUsageCap(c.dailyRequestCap, c.dailyTokenCap),
      },
    };
  }
  return current.guards;
}

/** Test helper. */
export function resetGuards() {
  current = null;
}
