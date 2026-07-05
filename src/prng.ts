// Source - https://stackoverflow.com/a/47593316
// Posted by bryc, modified by community. See post 'Timeline' for change history
// Retrieved 2026-07-05, License - CC BY-SA 4.0

export class PRNG {
  private seed: number;
  constructor(seed: number) {
    this.seed = seed;
  }
  public setSeed(seed: number) {
    this.seed = seed;
  }
  public random(): number {
    this.seed |= 0;
    this.seed = (this.seed + 0x9e3779b9) | 0;
    let t = this.seed ^ (this.seed >>> 16);
    t = Math.imul(t, 0x21f0aaad);
    t = t ^ (t >>> 15);
    t = Math.imul(t, 0x735a2d97);
    return ((t = t ^ (t >>> 15)) >>> 0) / 4294967296;
  }
}
