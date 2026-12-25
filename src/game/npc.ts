// Computer-controlled characters: traffic, oncoming cars, chasers, patrols, shooters and rivals.
// Each is fair by default: it signals before it acts (warn rises from 0 to 1 while it gets ready:
// draw a blinker, a flash or a "!" while warn > 0), so a player can react.

export interface Actor {
  active: boolean;
  /** The name you gave declareGame: "oncoming", "rival". */
  kind: string;
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  /** Which lane it is in, for lane games. */
  lane: number;
  /** Seconds until its next move. */
  timer: number;
  /** 0 to 1 while it signals its next move. Draw something while it is above 0. */
  warn: number;
  /** -1 or 1: which way its next move goes. */
  dir: number;
}

/** A fresh actor, for a Pool: new Pool(newActor, 24). */
export function newActor(): Actor {
  return { active: false, kind: "", x: 0, y: 0, w: 40, h: 70, vx: 0, vy: 0, lane: 0, timer: 0, warn: 0, dir: 1 };
}

/** Put an actor in place for a new life. */
export function place(a: Actor, kind: string, x: number, y: number, w = a.w, h = a.h): Actor {
  a.kind = kind;
  a.x = x;
  a.y = y;
  a.w = w;
  a.h = h;
  a.vx = a.vy = 0;
  a.warn = 0;
  a.timer = 1 + Math.random() * 2;
  a.dir = Math.random() < 0.5 ? -1 : 1;
  return a;
}

/** Slide toward a lane's x, a little each frame. */
function steer(a: Actor, laneXs: readonly number[], dt: number, rate = 6) {
  const target = laneXs[a.lane] ?? a.x;
  a.x += (target - a.x) * Math.min(1, rate * dt);
}

/**
 * Traffic you overtake: moves down the screen at speed (how fast the road scrolls past it) and now
 * and then changes lane, blinking for warnFor seconds first.
 */
export function traffic(a: Actor, dt: number, o: { speed: number; laneXs: readonly number[]; changeEvery?: number; warnFor?: number }): void {
  a.y += o.speed * dt;
  a.timer -= dt;
  const warnFor = o.warnFor ?? 0.7;
  if (a.timer <= warnFor && a.timer > 0) a.warn = 1 - a.timer / warnFor;
  if (a.timer <= 0) {
    const next = a.lane + a.dir;
    if (next >= 0 && next < o.laneXs.length) a.lane = next;
    a.dir = Math.random() < 0.5 ? -1 : 1;
    a.timer = (o.changeEvery ?? 2.5) * (0.7 + Math.random() * 0.6);
    a.warn = 0;
  }
  steer(a, o.laneXs, dt);
}

/** Coming straight at the player, fast: headlights first (warn is 1 while it is above the screen). */
export function oncoming(a: Actor, dt: number, o: { speed: number }): void {
  a.y += o.speed * dt;
  a.warn = a.y < 0 ? 1 : 0;
}

/** Follows the target, faster when far and slower when close, never above maxSpeed: tense but escapable. */
export function chaser(a: Actor, dt: number, target: { x: number; y: number }, o: { speed: number; maxSpeed?: number }): void {
  const dx = target.x - a.x;
  const dy = target.y - a.y;
  const distance = Math.hypot(dx, dy) || 1;
  const speed = Math.min(o.maxSpeed ?? o.speed * 1.6, o.speed * (0.6 + Math.min(distance, 400) / 400));
  a.vx = (dx / distance) * speed;
  a.vy = (dy / distance) * speed;
  a.x += a.vx * dt;
  a.y += a.vy * dt;
}

/** Back and forth between from and to along x (or y). */
export function patrol(a: Actor, dt: number, o: { from: number; to: number; speed: number; axis?: "x" | "y" }): void {
  const axis = o.axis ?? "x";
  a[axis] += a.dir * o.speed * dt;
  if (a[axis] <= Math.min(o.from, o.to)) a.dir = 1;
  if (a[axis] >= Math.max(o.from, o.to)) a.dir = -1;
}

/** Fires on a timer, after warning for warnFor seconds. True on the frame it fires: spawn the shot then. */
export function shooter(a: Actor, dt: number, o: { every: number; warnFor?: number }): boolean {
  a.timer -= dt;
  const warnFor = o.warnFor ?? 0.6;
  a.warn = a.timer <= warnFor && a.timer > 0 ? 1 - a.timer / warnFor : 0;
  if (a.timer > 0) return false;
  a.timer = o.every * (0.8 + Math.random() * 0.4);
  a.warn = 0;
  return true;
}

/**
 * A rival racing beside the player: holds a little ahead, and every so often blinks, then moves into
 * the player's lane to block. Moves up the screen when the player is slower, down when faster.
 */
export function rival(a: Actor, dt: number, player: { lane: number }, o: { laneXs: readonly number[]; drift?: number; blockEvery?: number; warnFor?: number }): void {
  a.y += (o.drift ?? 0) * dt;
  a.timer -= dt;
  const warnFor = o.warnFor ?? 0.8;
  a.warn = a.timer <= warnFor && a.timer > 0 ? 1 - a.timer / warnFor : 0;
  if (a.timer <= 0) {
    a.lane = player.lane;
    a.timer = (o.blockEvery ?? 3) * (0.8 + Math.random() * 0.4);
    a.warn = 0;
  }
  steer(a, o.laneXs, dt, 4);
}

/** True when it has left the screen by more than margin: set active = false then. */
export function offscreen(a: Actor, width: number, height: number, margin = 120): boolean {
  return a.x < -margin || a.x > width + margin || a.y < -margin * 3 || a.y > height + margin;
}

/** The actor's hit box, a little smaller than what is drawn, so near misses feel fair. x, y is its centre. */
export function hitBox(a: Actor, shrink = 0.8): { x: number; y: number; w: number; h: number } {
  const w = a.w * shrink;
  const h = a.h * shrink;
  return { x: a.x - w / 2, y: a.y - h / 2, w, h };
}
