import { useCallback, useEffect, useRef, useState } from "react";

import { collection, currentWallet, signIn } from "../lib/db";
import { errorMessage } from "../lib/format";
import { subscribeChanges } from "../lib/goodbuild/live";
import { isMiniPay, subscribeWallet, walletState } from "../lib/goodbuild/wallet";

/**
 * The game's leaderboard. Playing is free and needs no wallet; only posting a score does.
 * - In a browser, posting connects the wallet and asks for one free signature (no fee), then saves
 *   the wallet's best in this app's saved data, in the "scores" collection. Its rule must be in
 *   src/lib/dataRules.json exactly as SCORES_RULE below.
 * - Inside MiniPay, which allows no sign-in signature, a score is posted to the leaderboard contract
 *   instead (contracts/GameBoard.sol, with chainBoard from src/game/chainBoard.ts), for a small
 *   network fee in dollars.
 * The board shows both, one row per wallet. Scores come from players' own devices: say so on the page.
 */

/** The rule for src/lib/dataRules.json, under "collections": "scores": SCORES_RULE. */
export const SCORES_RULE = {
  create: "signed-in",
  read: ["anyone"],
  fields: { name: "string", score: "number", extra: "string" },
} as const;

export interface BoardEntry {
  /** Lowercase wallet address. */
  wallet: string;
  name: string;
  score: number;
  /** Anything small the game keeps with a score, such as the car or level. */
  extra?: string;
}

/** A leaderboard kept by a contract. Make it once (module level or useMemo), not on every render. */
export interface ChainBoard {
  /** Tells boards apart: the contract's address. */
  id: string;
  /** True where scores are posted to the contract (inside MiniPay). Elsewhere the contract is only read. */
  canSubmit: boolean;
  top(): Promise<BoardEntry[]>;
  /** Posts the score. Resolves false when it isn't above this wallet's best, so nothing was sent. */
  submit(name: string, score: number): Promise<boolean>;
}

interface ScoreValue {
  name: string;
  score: number;
  extra?: string;
}

export type PostResult = "saved" | "not-best" | "cancelled" | "failed";

const NAME_KEY = "board:name";

/** A name that is safe to show: no control characters or angle brackets, at most 20 characters. */
export function cleanName(text: string): string {
  return text.replace(/[\u0000-\u001f\u007f<>]/g, "").replace(/\s+/g, " ").trim().slice(0, 20);
}

/** The name this player used last time on this device. */
export function savedName(): string {
  try {
    return window.localStorage.getItem(NAME_KEY) ?? "";
  } catch {
    return "";
  }
}

/** The best score per wallet, highest first. */
function merge(entries: BoardEntry[], size: number): BoardEntry[] {
  const best = new Map<string, BoardEntry>();
  for (const e of entries) {
    const had = best.get(e.wallet);
    if (!had || e.score > had.score) best.set(e.wallet, e);
  }
  return [...best.values()].sort((a, b) => b.score - a.score).slice(0, size);
}

const cancelled = (e: unknown) => (e as { code?: unknown })?.code === 4001 || /user (rejected|denied)|rejected the request/i.test(String((e as Error)?.message ?? e));

/**
 * const board = useLeaderboard({ chain: miniPayBoard });
 * board.top (highest first), board.mine (this wallet's row), board.loading, board.error, board.retry(),
 * await board.post(name, score, extra) after a game over. Show it with <Leaderboard board={board} />
 * and <PostScore board={board} score={score} /> from src/game/Leaderboard.tsx.
 */
export function useLeaderboard(options: { collection?: string; chain?: ChainBoard; size?: number } = {}) {
  const name = options.collection ?? "scores";
  const size = Math.max(1, Math.min(options.size ?? 10, 50));
  const chainRef = useRef(options.chain);
  chainRef.current = options.chain;
  const chainId = options.chain?.id ?? "";
  const [top, setTop] = useState<BoardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [posting, setPosting] = useState(false);
  const [account, setAccount] = useState<string | null>(() => walletState().account?.toLowerCase() ?? null);
  useEffect(() => subscribeWallet(() => setAccount(walletState().account?.toLowerCase() ?? null)), []);

  const loaded = useRef(false);
  const load = useCallback(async () => {
    // Only the first load shows the skeleton; later ones keep the board on screen.
    if (!loaded.current) setLoading(true);
    setError(null);
    try {
      const chain = chainRef.current;
      const [saved, onChain] = await Promise.all([
        collection<ScoreValue>(name)
          .list({ orderBy: "score", dir: "desc", limit: Math.min(size * 2, 100) })
          .then((page) =>
            page.records
              .filter((r) => r.owner?.startsWith("0x"))
              .map((r) => ({
                wallet: r.owner!.toLowerCase(),
                name: cleanName(String(r.value?.name ?? "")) || "Player",
                score: Math.max(0, Number(r.value?.score) || 0),
                ...(typeof r.value?.extra === "string" ? { extra: r.value.extra } : {}),
              })),
          ),
        // A contract that can't be read (not deployed here, no network) leaves the saved scores showing.
        chain ? chain.top().catch(() => [] as BoardEntry[]) : Promise.resolve([] as BoardEntry[]),
      ]);
      setTop(merge([...saved, ...onChain], size));
      loaded.current = true;
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setLoading(false);
    }
  }, [name, size, chainId]);

  useEffect(() => {
    void load();
  }, [load]);

  // Someone's new score (a saved-data write or a MiniPay transaction), the tab coming back, a refresh
  // button: fetch again (D159). No timer: scores change when a game ends, not every few seconds.
  useEffect(() => subscribeChanges(() => load(), { on: ["data", "tx", "wallet", "focus", "manual"] }), [load]);

  /** Post a finished run. Asks for the wallet when needed. Never throws: read the result and board.error. */
  const post = useCallback(
    async (playerName: string, score: number, extra?: string): Promise<PostResult> => {
      const clean = cleanName(playerName) || "Player";
      const value = Math.max(0, Math.floor(score));
      try {
        window.localStorage.setItem(NAME_KEY, clean);
      } catch {
        /* storage is blocked: the name just isn't remembered */
      }
      setPosting(true);
      setError(null);
      try {
        if (isMiniPay()) {
          const chain = chainRef.current;
          if (!chain?.canSubmit) throw new Error("The leaderboard isn't open in MiniPay yet. Its owner needs to deploy it first.");
          if (!(await chain.submit(clean, value))) return "not-best";
        } else {
          // One free signature proves the wallet is theirs. A different wallet than the one signed in signs again.
          const account = walletState().account?.toLowerCase();
          let wallet = await currentWallet().catch(() => null);
          if (!wallet || (account && wallet.toLowerCase() !== account)) wallet = await signIn();
          const store = collection<ScoreValue>(name);
          const mine = await store.get("best");
          if (mine && Number(mine.value?.score) >= value) return "not-best";
          await store.put("best", extra === undefined ? { name: clean, score: value } : { name: clean, score: value, extra: String(extra).slice(0, 200) });
        }
        await load();
        return "saved";
      } catch (e) {
        if (cancelled(e)) return "cancelled";
        setError(errorMessage(e));
        return "failed";
      } finally {
        setPosting(false);
      }
    },
    [name, load],
  );

  const mine = account ? top.find((e) => e.wallet === account) : undefined;
  return { top, mine, account, loading, error, posting, post, retry: load, inMiniPay: isMiniPay() };
}

export type LeaderboardState = ReturnType<typeof useLeaderboard>;
