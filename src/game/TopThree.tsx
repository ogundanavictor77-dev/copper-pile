import type { ReactNode } from "react";
import { Trophy } from "lucide-react";

import type { BoardEntry, LeaderboardState } from "./leaderboard.ts";

/** The top three, small enough for the race screen itself: over a corner of the canvas or just above it. */
export function TopThree({ board, icon, className = "" }: { board: LeaderboardState; icon?: (entry: BoardEntry) => ReactNode; className?: string }) {
  const top = board.top.slice(0, 3);
  if (!top.length) return null;
  return (
    <ol aria-label="Top three" className={"space-y-0.5 rounded-xl bg-card/90 px-3 py-2 text-xs shadow " + className}>
      {top.map((e, i) => (
        <li key={e.wallet} className={"flex items-center gap-2 " + (e.wallet === board.account ? "font-semibold" : "")}>
          {i === 0 ? <Trophy className="size-3 text-accent" aria-hidden /> : <span className="w-3 text-center text-muted-foreground">{i + 1}</span>}
          {icon?.(e)}
          <span className="max-w-24 truncate">{e.name}</span>
          <span className="ml-auto tabular-nums">{e.score.toLocaleString()}</span>
        </li>
      ))}
    </ol>
  );
}
