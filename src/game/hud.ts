import type { Effects } from "./powerups";
import { EFFECT_COLOURS } from "./powerups";

// The score panel at the top of the game: easy to read on any background, the same in every game.
// Call drawHud last in onFrame, after the game and the particles.

/** A dark rounded box to put text on. */
export function drawPanel(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, radius = 12): void {
  ctx.fillStyle = "rgba(10, 12, 20, 0.62)";
  ctx.beginPath();
  // roundRect is missing on older phones (iOS 15 Safari): draw the same corners with arcTo there.
  if (ctx.roundRect) ctx.roundRect(x, y, w, h, radius);
  else {
    const r = Math.min(radius, w / 2, h / 2);
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  ctx.fill();
}

/**
 * The score, and whatever else the game counts. distance in metres, lives as hearts, combo as "x3",
 * and a shrinking bar for each running power-up under the panel.
 */
export function drawHud(
  ctx: CanvasRenderingContext2D,
  width: number,
  o: { score: number; best?: number; distance?: number; lives?: number; combo?: number; effects?: Effects; accent?: string; font?: string },
): void {
  const font = o.font ?? "system-ui, sans-serif";
  const panelW = Math.min(width - 24, 200);
  drawPanel(ctx, 12, 12, panelW, o.distance !== undefined || o.best !== undefined ? 58 : 44);
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 26px " + font;
  ctx.fillText(Math.floor(o.score).toLocaleString(), 24, 44);
  ctx.font = "12px " + font;
  ctx.fillStyle = "rgba(255,255,255,0.75)";
  const under = [o.distance !== undefined ? Math.floor(o.distance) + " m" : "", o.best !== undefined ? "Best " + Math.floor(o.best).toLocaleString() : ""].filter(Boolean).join("  ·  ");
  if (under) ctx.fillText(under, 24, 62);
  if (o.combo && o.combo > 1) {
    ctx.fillStyle = o.accent ?? "#facc15";
    ctx.font = "bold 18px " + font;
    ctx.textAlign = "right";
    ctx.fillText("x" + o.combo, 12 + panelW - 12, 40);
    ctx.textAlign = "left";
  }
  if (o.lives !== undefined) {
    ctx.font = "18px " + font;
    ctx.textAlign = "right";
    ctx.fillText("❤".repeat(Math.max(0, Math.min(5, o.lives))), width - 16, 38);
    ctx.textAlign = "left";
  }
  let row = 0;
  o.effects?.each((name, fraction) => {
    const y = 78 + row * 14;
    ctx.fillStyle = "rgba(10, 12, 20, 0.5)";
    ctx.fillRect(12, y, panelW, 8);
    ctx.fillStyle = EFFECT_COLOURS[name] ?? o.accent ?? "#ffffff";
    ctx.fillRect(12, y, panelW * fraction, 8);
    row++;
  });
}

/** A big centred message over the game: "Ready?", "Shield!", "Level 2". */
export function drawBanner(ctx: CanvasRenderingContext2D, width: number, height: number, text: string, colour = "#ffffff"): void {
  ctx.font = "bold 32px system-ui, sans-serif";
  const w = Math.min(width - 32, ctx.measureText(text).width + 48);
  drawPanel(ctx, (width - w) / 2, height / 2 - 34, w, 56, 16);
  ctx.fillStyle = colour;
  ctx.textAlign = "center";
  ctx.fillText(text, width / 2, height / 2 + 6);
  ctx.textAlign = "left";
}
