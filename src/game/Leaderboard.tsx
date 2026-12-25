import { useState, type ReactNode } from "react";
import { Trophy } from "lucide-react";

import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Skeleton } from "../components/ui/skeleton";
import { shortAddress } from "../lib/utils";
import { savedName, type BoardEntry, type LeaderboardState, type PostResult } from "./leaderboard.ts";

/**
 * The top of the board: loading, empty, failed with Retry, and "You" on the player's own row.
 * icon draws something small next to each name (their car, from the game's own drawing, with Sprite).
 */
export function Leaderboard({
  board,
  title = "Leaderboard",
  icon,
  className = "",
}: {
  board: LeaderboardState;
  title?: string;
  icon?: (entry: BoardEntry) => ReactNode;
  className?: string;
}) {
  return (
    <section className={"rounded-xl border border-border bg-card p-4 " + className} aria-labelledby="board-title">
      <h2 id="board-title" className="mb-3 flex items-center gap-2 text-sm font-semibold">
        <Trophy className="size-4 text-accent" aria-hidden />
        {title}
      </h2>
      {board.loading && !board.top.length ? (
        <div className="space-y-2">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-8 w-full" />
          ))}
        </div>
      ) : board.error && !board.top.length ? (
        <div className="space-y-2 text-sm">
          <p className="text-muted-foreground">The leaderboard didn't load. {board.error}</p>
          <Button size="sm" variant="outline" onClick={() => void board.retry()}>
            Try again
          </Button>
        </div>
      ) : !board.top.length ? (
        <p className="text-sm text-muted-foreground">No scores yet. Be the first on the board.</p>
      ) : (
        <ol className="space-y-1">
          {board.top.map((e, i) => {
            const you = e.wallet === board.account;
            return (
              <li key={e.wallet} className={"flex min-h-10 items-center gap-3 rounded-lg px-2 text-sm " + (you ? "bg-muted font-semibold" : "")}>
                <span className="w-5 text-right tabular-nums text-muted-foreground">{i + 1}</span>
                {icon?.(e)}
                <span className="min-w-0 flex-1 truncate">
                  {e.name}
                  {you ? " (you)" : <span className="ml-1 text-xs font-normal text-muted-foreground">{shortAddress(e.wallet)}</span>}
                </span>
                <span className="tabular-nums">{e.score.toLocaleString()}</span>
              </li>
            );
          })}
        </ol>
      )}
      <p className="mt-3 text-xs text-muted-foreground">Scores are sent by players' own devices.</p>
    </section>
  );
}

const SAID: Record<Exclude<PostResult, "failed">, string> = {
  saved: "You're on the board!",
  "not-best": "Your best on the board is already higher. Beat it to move up.",
  cancelled: "Not posted. You can try again any time.",
};

/**
 * Post a finished run: a name box and one button. Playing never needs a wallet; this is the only
 * place that asks for one, and it says so before the person taps.
 */
export function PostScore({ board, score, extra, className = "" }: { board: LeaderboardState; score: number; extra?: string; className?: string }) {
  const [name, setName] = useState(savedName);
  const [result, setResult] = useState<PostResult | null>(null);
  if (score <= 0) return null;
  if (result === "saved") return <p className={"text-sm font-medium " + className}>{SAID.saved}</p>;
  return (
    <form
      className={"space-y-2 " + className}
      onSubmit={async (e) => {
        e.preventDefault();
        setResult(await board.post(name, score, extra));
      }}
    >
      <label htmlFor="board-name" className="text-sm font-medium">
        Your name on the board
      </label>
      <div className="flex gap-2">
        <Input id="board-name" value={name} maxLength={20} autoComplete="nickname" placeholder="Your name" onChange={(e) => setName(e.target.value)} className="min-h-11" />
        <Button type="submit" disabled={board.posting || !name.trim()} className="min-h-11 shrink-0">
          {board.posting ? "Waiting for your wallet…" : "Post score"}
        </Button>
      </div>
      <p className="text-xs text-muted-foreground">
        {board.inMiniPay ? "Posting costs a small network fee, paid in dollars." : "Posting asks your wallet for one free signature, no fee. Playing never needs a wallet."}
      </p>
      {result && result !== "failed" && <p className="text-sm">{SAID[result]}</p>}
      {result === "failed" && board.error && (
        <p className="text-sm text-danger" role="alert">
          {board.error}
        </p>
      )}
    </form>
  );
}
