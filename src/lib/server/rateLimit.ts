/**
 * In-memory sliding-window rate limiter. Single container, so memory is fine;
 * counts reset when the server restarts.
 */

export interface RateCheck {
  ok: boolean;
  /** Seconds until the next request would be allowed (only when !ok). */
  retryAfter?: number;
}

export class SlidingWindowLimiter {
  private hits = new Map<string, number[]>();
  private lastSweep = 0;

  constructor(
    private readonly limit: number,
    private readonly windowMs: number,
    private readonly now: () => number = Date.now,
  ) {}

  /** Records a hit for `key` if allowed. */
  hit(key: string): RateCheck {
    const t = this.now();
    this.sweep(t);
    const recent = (this.hits.get(key) ?? []).filter((ts) => t - ts < this.windowMs);
    if (recent.length >= this.limit) {
      this.hits.set(key, recent);
      const retryMs = this.windowMs - (t - recent[0]);
      return { ok: false, retryAfter: Math.max(1, Math.ceil(retryMs / 1000)) };
    }
    recent.push(t);
    this.hits.set(key, recent);
    return { ok: true };
  }

  /** Would `key` be allowed right now? Does not record a hit. */
  peek(key: string): RateCheck {
    const t = this.now();
    const recent = (this.hits.get(key) ?? []).filter((ts) => t - ts < this.windowMs);
    if (recent.length >= this.limit) {
      const retryMs = this.windowMs - (t - recent[0]);
      return { ok: false, retryAfter: Math.max(1, Math.ceil(retryMs / 1000)) };
    }
    return { ok: true };
  }

  /** Drop keys with no recent hits so memory stays bounded. */
  private sweep(t: number) {
    if (t - this.lastSweep < this.windowMs) return;
    this.lastSweep = t;
    for (const [key, list] of this.hits) {
      if (list.every((ts) => t - ts >= this.windowMs)) this.hits.delete(key);
    }
  }
}

/** Per-minute and per-hour limits checked together; a hit is recorded only if both allow it. */
export class IpRateLimiter {
  private readonly minute: SlidingWindowLimiter;
  private readonly hour: SlidingWindowLimiter;

  constructor(perMinute: number, perHour: number, now: () => number = Date.now) {
    this.minute = new SlidingWindowLimiter(perMinute, 60_000, now);
    this.hour = new SlidingWindowLimiter(perHour, 3_600_000, now);
  }

  hit(ip: string): RateCheck {
    const m = this.minute.peek(ip);
    if (!m.ok) return m;
    const h = this.hour.peek(ip);
    if (!h.ok) return h;
    this.minute.hit(ip);
    this.hour.hit(ip);
    return { ok: true };
  }
}
