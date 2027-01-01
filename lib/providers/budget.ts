/** Counts upstream calls and refuses new ones at half of the provider's limit. */
export class Budget {
  private calls: number[] = [];
  constructor(readonly perMinute: number, private readonly now: () => number = Date.now) {}
  get allowed() { return Math.max(1, Math.floor(this.perMinute / 2)); }
  take(): boolean {
    const t = this.now();
    this.calls = this.calls.filter((c) => t - c < 60_000);
    if (this.calls.length >= this.allowed) return false;
    this.calls.push(t);
    return true;
  }
}
