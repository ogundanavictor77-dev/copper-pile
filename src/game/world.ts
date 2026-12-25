// Spawning and difficulty: what makes a game a game rather than a demo.

/** A random number from low up to high. */
const between = (low: number, high: number) => low + Math.random() * (high - low);

/**
 * Objects reused instead of made new every frame: cars, coins, bullets. Make one pool per kind, once,
 * outside onFrame. get() hands back a free one (or null when all are busy: skip that spawn).
 *   const cars = new Pool(() => ({ active: false, x: 0, y: 0, kind: "oncoming" }), 24);
 *   const car = cars.get(); if (car) { car.x = ...; spawned(car.kind); }
 *   cars.each((c) => { c.y += speed * dt; if (c.y > height) c.active = false; });
 */
export class Pool<T extends { active: boolean }> {
  readonly items: T[] = [];

  constructor(make: () => T, size = 32) {
    for (let i = 0; i < size; i++) {
      const item = make();
      item.active = false;
      this.items.push(item);
    }
  }

  get(): T | null {
    for (const item of this.items) {
      if (!item.active) {
        item.active = true;
        return item;
      }
    }
    return null;
  }

  each(fn: (item: T) => void): void {
    for (const item of this.items) if (item.active) fn(item);
  }

  /** The first active item that passes, or undefined: use it for hits. */
  find(test: (item: T) => boolean): T | undefined {
    for (const item of this.items) if (item.active && test(item)) return item;
    return undefined;
  }

  count(): number {
    let n = 0;
    for (const item of this.items) if (item.active) n++;
    return n;
  }

  clear(): void {
    for (const item of this.items) item.active = false;
  }
}

/** How hard the game is: 0 at the start, rising to 1 after full seconds of play, never past 1. */
export function difficulty(seconds: number, full = 90): number {
  return Math.min(1, Math.max(0, seconds / full));
}

/**
 * Something on a timer that comes faster as the game gets harder. The first one arrives after
 * grace seconds (keep it short: a player must meet an obstacle within 3 seconds), then every
 * "every" seconds at the start down to "fastest" at full difficulty, never two closer than "fastest".
 *   const traffic = new Spawner({ every: 1.6, fastest: 0.55 });
 *   if (traffic.tick(dt, difficulty(time))) spawnCar();
 */
export class Spawner {
  private wait: number;

  constructor(private readonly options: { every: number; fastest: number; grace?: number; jitter?: number }) {
    this.wait = options.grace ?? 1.2;
  }

  tick(dt: number, level = 0): boolean {
    this.wait -= dt;
    if (this.wait > 0) return false;
    const { every, fastest, jitter = 0.25 } = this.options;
    const gap = every + (fastest - every) * Math.min(1, Math.max(0, level));
    this.wait = Math.max(fastest, gap * between(1 - jitter, 1 + jitter));
    return true;
  }

  /** For a new round. */
  reset(grace = this.options.grace ?? 1.2): void {
    this.wait = grace;
  }
}

/** The centre x of each of n lanes across the game's width, with margin left and right. */
export function lanes(n: number, width: number, margin = 0): number[] {
  const inner = width - margin * 2;
  return Array.from({ length: n }, (_, i) => margin + (inner / n) * (i + 0.5));
}

/** One item from a list. Weights, when given, make some come up more often. */
export function pick<T>(items: readonly T[], weights?: readonly number[]): T {
  if (!weights) return items[Math.floor(Math.random() * items.length)];
  const total = weights.reduce((a, b) => a + b, 0);
  let r = Math.random() * total;
  for (let i = 0; i < items.length; i++) {
    r -= weights[i] ?? 0;
    if (r <= 0) return items[i];
  }
  return items[items.length - 1];
}
