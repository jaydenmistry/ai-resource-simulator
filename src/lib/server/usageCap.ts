/**
 * Total daily usage cap across all visitors (bounds cost on Jayden's key).
 * The day rolls over at 00:00 UTC. In-memory: resets on restart.
 */
export class DailyUsageCap {
  private day = "";
  private requests = 0;
  private tokens = 0;

  constructor(
    private readonly requestCap: number,
    /** 0 disables the token cap. */
    private readonly tokenCap: number,
    private readonly now: () => number = Date.now,
  ) {}

  private roll() {
    const today = new Date(this.now()).toISOString().slice(0, 10);
    if (today !== this.day) {
      this.day = today;
      this.requests = 0;
      this.tokens = 0;
    }
  }

  /** Seconds until the next UTC midnight. */
  private secondsToReset(): number {
    const t = this.now();
    const next = new Date(t);
    next.setUTCHours(24, 0, 0, 0);
    return Math.max(1, Math.ceil((next.getTime() - t) / 1000));
  }

  /** Reserve one request slot. Returns ok:false with retryAfter when the cap is hit. */
  reserve(): { ok: boolean; retryAfter?: number } {
    this.roll();
    if (this.requests >= this.requestCap || (this.tokenCap > 0 && this.tokens >= this.tokenCap)) {
      return { ok: false, retryAfter: this.secondsToReset() };
    }
    this.requests += 1;
    return { ok: true };
  }

  addTokens(n: number) {
    this.roll();
    if (Number.isFinite(n) && n > 0) this.tokens += n;
  }

  snapshot() {
    this.roll();
    return { day: this.day, requests: this.requests, tokens: this.tokens };
  }
}
