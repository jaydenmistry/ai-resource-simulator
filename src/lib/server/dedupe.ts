/** Remembers request ids for a TTL so a repeated submission is rejected. In-memory. */
export class RequestIdCache {
  private seen = new Map<string, number>();

  constructor(
    private readonly ttlMs: number,
    private readonly now: () => number = Date.now,
    private readonly maxEntries = 20_000,
  ) {}

  /** Returns true if `id` was already seen within the TTL; otherwise records it. */
  isDuplicate(id: string): boolean {
    const t = this.now();
    const prev = this.seen.get(id);
    if (prev !== undefined && t - prev < this.ttlMs) return true;
    this.seen.set(id, t);
    if (this.seen.size > this.maxEntries) this.prune(t);
    return false;
  }

  private prune(t: number) {
    for (const [id, ts] of this.seen) {
      if (t - ts >= this.ttlMs) this.seen.delete(id);
    }
    // Still too big (flood of fresh ids): drop oldest entries (Map keeps insertion order).
    while (this.seen.size > this.maxEntries) {
      const oldest = this.seen.keys().next().value;
      if (oldest === undefined) break;
      this.seen.delete(oldest);
    }
  }
}
