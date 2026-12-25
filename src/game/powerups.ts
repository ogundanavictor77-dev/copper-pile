// Power-ups that last a few seconds: a shield, a magnet, slow motion, double score, a boost.
//   const effects = new Effects();             // once, outside onFrame
//   effects.activate("shield", 5);             // when one is picked up
//   if (effects.isActive("shield")) ...        // in the game's rules
//   effects.update(dt, (name) => sfx.tap());   // every frame; the callback runs when one ends
//   drawHud(ctx, width, { score, effects });   // shows each one's shrinking bar

export type EffectName = "shield" | "magnet" | "slow" | "double" | "boost" | "life" | (string & {});

/** Colours for the bars of the common effects. Others get the accent. */
export const EFFECT_COLOURS: Record<string, string> = {
  shield: "#38bdf8",
  magnet: "#f472b6",
  slow: "#a78bfa",
  double: "#facc15",
  boost: "#fb923c",
  life: "#4ade80",
};

export class Effects {
  private left = new Map<string, number>();
  private total = new Map<string, number>();

  /** Start one, or top it up if it's already running. */
  activate(name: EffectName, seconds: number): void {
    const now = this.left.get(name) ?? 0;
    const next = Math.max(now, seconds);
    this.left.set(name, next);
    this.total.set(name, Math.max(next, this.total.get(name) ?? 0));
  }

  isActive(name: EffectName): boolean {
    return (this.left.get(name) ?? 0) > 0;
  }

  /** Seconds left, 0 when it isn't running. */
  remaining(name: EffectName): number {
    return Math.max(0, this.left.get(name) ?? 0);
  }

  /** 1 when it has just started, falling to 0 as it runs out. */
  fraction(name: EffectName): number {
    const total = this.total.get(name) ?? 0;
    return total > 0 ? Math.min(1, this.remaining(name) / total) : 0;
  }

  /** End one now (a shield that took a hit). */
  end(name: EffectName): void {
    this.left.delete(name);
    this.total.delete(name);
  }

  update(dt: number, onEnd?: (name: string) => void): void {
    for (const [name, left] of this.left) {
      const next = left - dt;
      if (next > 0) {
        this.left.set(name, next);
      } else {
        this.left.delete(name);
        this.total.delete(name);
        onEnd?.(name);
      }
    }
  }

  /** Each running effect, for drawing. */
  each(fn: (name: string, fraction: number) => void): void {
    for (const name of this.left.keys()) fn(name, this.fraction(name));
  }

  clear(): void {
    this.left.clear();
    this.total.clear();
  }
}
