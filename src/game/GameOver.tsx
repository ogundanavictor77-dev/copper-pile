import { useState, type ReactNode } from "react";
import { Share2 } from "lucide-react";

import { Button } from "../components/ui/button";
import { shareScore } from "./extras";

/**
 * The game-over panel, ON the game: put it inside the box that holds GameCanvas
 * (<div className="relative"> <GameCanvas ... /> {screen === "over" && <GameOver ... />} </div>), so
 * Play again is where the player's thumb already is, with nothing to scroll to. Under it, pass the
 * post-score form as children (<PostScore ... />) and it sits in the same panel.
 */
export function GameOver({
  score,
  best,
  stats = [],
  onAgain,
  againLabel = "Play again",
  shareText,
  children,
}: {
  score: number;
  best: number;
  /** A few more numbers from the run: [{ label: "Distance", value: "1,240 m" }, { label: "Coins", value: 32 }]. */
  stats?: Array<{ label: string; value: ReactNode }>;
  onAgain: () => void;
  againLabel?: string;
  /** Offer Share with this text ("I drove 1,240 m in Neon Drift"). */
  shareText?: string;
  children?: ReactNode;
}) {
  const [shared, setShared] = useState<string | null>(null);
  const newBest = score > 0 && score >= best;
  // Play again and the post-score form come straight after the score, so on a phone both show without
  // scrolling (the run check looks); the run's other numbers go last.
  return (
    <div role="dialog" aria-label="Game over" className="absolute inset-x-3 bottom-3 max-h-[calc(100%-1.5rem)] overflow-y-auto rounded-2xl bg-card/95 p-4 text-foreground shadow-xl backdrop-blur">
      <div className="flex items-end justify-between gap-3">
        <div>
          <p className={"text-sm " + (newBest ? "font-semibold text-accent" : "text-muted-foreground")}>{newBest ? "New best!" : "Game over"}</p>
          <p className="text-4xl font-bold leading-none tabular-nums">{Math.floor(score).toLocaleString()}</p>
        </div>
        <p className="text-right text-xs text-muted-foreground">
          Best
          <span className="block text-lg font-semibold text-foreground tabular-nums">{Math.floor(Math.max(best, score)).toLocaleString()}</span>
        </p>
      </div>
      <div className="mt-3 flex gap-2">
        <Button className="min-h-12 flex-1 text-base" onClick={onAgain} autoFocus>
          {againLabel}
        </Button>
        {shareText && (
          <Button variant="outline" className="min-h-12" aria-label="Share your score" onClick={async () => setShared((await shareScore(shareText)) === "copied" ? "Copied" : null)}>
            <Share2 className="size-4" />
            {shared ?? "Share"}
          </Button>
        )}
      </div>
      {children && <div className="mt-3">{children}</div>}
      {stats.length > 0 && (
        <dl className="mt-3 grid grid-cols-3 gap-2 text-center text-xs">
          {stats.slice(0, 6).map((s) => (
            <div key={s.label} className="rounded-lg bg-muted p-2">
              <dt className="text-muted-foreground">{s.label}</dt>
              <dd className="text-sm font-semibold tabular-nums">{s.value}</dd>
            </div>
          ))}
        </dl>
      )}
    </div>
  );
}
