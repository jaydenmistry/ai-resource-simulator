/**
 * Total daily usage cap across all visitors (bounds cost on Jayden's key).
 * The day rolls over at midnight Pacific time, when Google resets the Gemini free-tier
 * daily quota, so the app's cap and Google's line up. In-memory: resets on restart.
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
    private readonly timeZone = "America/Los_Angeles",
  ) {}

  /** Wall-clock parts of `t` in the reset time zone. */
  private parts(t: number) {
    const f = new Intl.DateTimeFormat("en-CA", {
      timeZone: this.timeZone,
      hourCycle: "h23",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
    const p = Object.fromEntries(f.formatToParts(new Date(t)).map((x) => [x.type, x.value]));
    return { day: `${p.year}-${p.month}-${p.day}`, secs: Number(p.hour) * 3600 + Number(p.minute) * 60 + Number(p.second) };
  }

  private roll() {
    const today = this.parts(this.now()).day;
    if (today !== this.day) {
      this.day = today;
      this.requests = 0;
      this.tokens = 0;
    }
  }

  /** Seconds until the next midnight in the reset time zone (off by up to an hour on DST days). */
  private secondsToReset(): number {
    return Math.max(1, 86_400 - this.parts(this.now()).secs);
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
