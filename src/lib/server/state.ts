/**
 * Process-wide guard state for /api/chat (single container, in-memory).
 * Everything here resets when the server restarts. Instances are rebuilt if
 * the configured limits change.
 */
import type { ChatConfig } from "./config";
import { RequestIdCache } from "./dedupe";
import { IpRateLimiter } from "./rateLimit";
import { DailyUsageCap } from "./usageCap";

export interface Guards {
  limiter: IpRateLimiter;
  dedupe: RequestIdCache;
  cap: DailyUsageCap;
}

let current: { sig: string; guards: Guards } | null = null;

export function guardsFor(c: ChatConfig): Guards {
  const sig = [c.ratePerMinute, c.ratePerHour, c.duplicateTtlMs, c.dailyRequestCap, c.dailyTokenCap].join(":");
  if (!current || current.sig !== sig) {
    current = {
      sig,
      guards: {
        limiter: new IpRateLimiter(c.ratePerMinute, c.ratePerHour),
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
