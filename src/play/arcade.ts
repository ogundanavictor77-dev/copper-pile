export type { GameInput } from "../game/GameCanvas";
export type { GameCatalogue } from "../game/probe";
export type { Fx, Song } from "./fx";

/** The fields every arcade run has: the shell reads score, detail and over, the probe reads x, y and speed. */
export function run(x: number, y: number, detail: string) {
  return { x, y, t: 0, speed: 0, score: 0, detail, over: "" };
}
