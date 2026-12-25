import { useEffect, useRef, type CSSProperties } from "react";

/**
 * A game drawing outside the game: a car in the garage, a skin in the store, the player's ship next
 * to their name on the leaderboard. Write each thing's drawing once, as a function that draws into a
 * box (drawCar(ctx, x, y, w, h, colour)), call it in the game's onFrame, and show it here with
 *   <Sprite draw={(ctx, w, h) => drawCar(ctx, 0, 0, w, h, "#e11d48")} width={96} height={128} label="Red racer" />
 * so the store shows exactly what the game draws, sharp at any screen density.
 */
export function Sprite({
  draw,
  width = 96,
  height = width,
  label,
  className,
  style,
}: {
  draw: (ctx: CanvasRenderingContext2D, width: number, height: number) => void;
  width?: number;
  height?: number;
  /** What a screen reader calls the picture. Leave it out when the text next to it says the same. */
  label?: string;
  className?: string;
  style?: CSSProperties;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const ratio = Math.min(window.devicePixelRatio || 1, 3);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, width, height);
    draw(ctx, width, height);
  }, [draw, width, height]);
  return (
    <canvas
      ref={ref}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={className}
      style={{ display: "inline-block", width, height, flexShrink: 0, ...style }}
    />
  );
}
