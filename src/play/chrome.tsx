import { useEffect, useRef, useState, type ReactNode } from "react";
import { Pause, Trophy, Volume2, VolumeX, X } from "lucide-react";
import { GameMenu } from "../game/GameMenu";
import { GameOver } from "../game/GameOver";
import { Leaderboard, PostScore } from "../game/Leaderboard.tsx";
import { useLeaderboard } from "../game/leaderboard.ts";
import { bestScore, saveBest } from "../game/storage";
import { isMuted, setMuted } from "../game/sound";
import { buzz, music, sound, type Song } from "./fx";
import { TitleArt } from "./title";
import { GAME_ID, GAME_NAME, TAGLINE, PLACE, HOW, SUBJECT, SUBJECT_LABEL, LEVELS, PAUSE_TITLE, POWER_UPS } from "./identity";

export type Screen = "menu" | "playing" | "paused" | "over";
const LEVEL_NAMES = ["Easy", "Medium", "Hard"];

function savedLevel() {
  try {
    const saved = window.localStorage.getItem("level:" + GAME_ID);
    return saved === "0" ? 0 : saved === "2" ? 2 : 1;
  } catch {
    return 1;
  }
}

export function useSession(song?: Song) {
  const [screen, setScreen] = useState<Screen>("menu");
  const [muted, setSound] = useState(isMuted);
  const [best, setBest] = useState(() => bestScore(GAME_ID));
  const [result, setResult] = useState({ score: 0, note: "", fresh: false });
  const [level, setLevelState] = useState(savedLevel);
  const active = useRef<Screen>("menu");

  function go(next: Screen) {
    active.current = next;
    setScreen(next);
    if (next === "playing" && song) music.play(song);
    else music.stop();
  }

  function finish(score: number, note: string) {
    if (active.current !== "playing" && active.current !== "paused") return;
    const previous = bestScore(GAME_ID);
    const fresh = score > 0 && score > previous;
    setResult({ score, note, fresh });
    saveBest(score, GAME_ID);
    if (fresh) { sound.fanfare(); buzz([30, 40, 60]); } else { sound.lose(); buzz(80); }
    go("over");
  }

  function start() {
    setBest(bestScore(GAME_ID));
    sound.select();
    go("playing");
  }

  function mute() {
    setMuted(!muted);
    setSound(!muted);
    if (muted) {
      sound.tap();
      if (active.current === "playing" && song) music.play(song);
    } else music.stop();
  }

  function setLevel(n: number) {
    setLevelState(n);
    try { window.localStorage.setItem("level:" + GAME_ID, String(n)); } catch { /* fine */ }
  }

  useEffect(() => {
    const key = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !event.repeat && active.current === "playing") {
        event.preventDefault();
        go("paused");
      }
    };
    const hidden = () => { if (document.hidden && active.current === "playing") go("paused"); };
    window.addEventListener("keydown", key);
    document.addEventListener("visibilitychange", hidden);
    return () => {
      window.removeEventListener("keydown", key);
      document.removeEventListener("visibilitychange", hidden);
      music.stop();
    };
  }, []);

  return { screen, muted, best, result, level, active, go, start, finish, mute, setLevel };
}

export type Session = ReturnType<typeof useSession>;

function Confetti() {
  return <div className="confetti" aria-hidden>{Array.from({ length: 28 }, (_, i) => <i key={i} style={{
    left: ((i * 37) % 100) + "%", animationDelay: ((i % 7) * 0.09) + "s", transform: "rotate(" + (i * 47) + "deg)",
  }} />)}</div>;
}

export function Chrome({ session, start, children, score, status, arcade, abandon, hud }: {
  session: Session;
  start: () => void;
  children: ReactNode;
  score: number;
  status: string;
  arcade?: boolean;
  abandon?: () => void;
  /** Extra HUD chips from the game (lives, combo, turn). */
  hud?: ReactNode;
}) {
  const board = useLeaderboard();
  const { screen, muted, best, result, level, go, mute, setLevel } = session;
  const [sheet, setSheet] = useState(false);
  const playFocus = useRef<HTMLElement>(null);
  const resumeFocus = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (screen === "playing") playFocus.current?.focus({ preventScroll: true });
    if (screen === "paused") resumeFocus.current?.focus({ preventScroll: true });
    if (screen !== "menu") setSheet(false);
  }, [screen]);

  return <main className={"daily " + (arcade ? "arcade" : "tabletop")} data-screen={screen} data-game={GAME_ID}>
    <div className="backdrop" aria-hidden />
    <section className="stage" aria-label={GAME_NAME + " game"} tabIndex={-1} ref={playFocus}>
      {arcade || screen !== "menu" ? children : null}
    </section>
    <header className="hud">
      <div className="hud-score">
        <small>{screen === "menu" ? "Best" : "Score"}</small>
        <b key={screen === "menu" ? "best" : score} className={screen === "menu" ? "" : "bump"}>{(screen === "menu" ? best : score).toLocaleString()}</b>
      </div>
      {screen !== "menu" && hud && <div className="hud-chips">{hud}</div>}
      <div className="hud-buttons" onKeyDown={(event) => { if (event.key === " " || event.key === "Enter") event.stopPropagation(); }}>
        {screen === "playing" && <button type="button" aria-label="Pause" onClick={() => go("paused")}><Pause size={20} aria-hidden /></button>}
        <button type="button" aria-label={muted ? "Unmute sound" : "Mute sound"} onClick={mute}>
          {muted ? <VolumeX size={20} aria-hidden /> : <Volume2 size={20} aria-hidden />}
        </button>
      </div>
    </header>
    {arcade && <p className="status sr-only" aria-live="polite">{screen === "playing" ? status : ""}</p>}
    {screen === "menu" && <div className="title-screen">
      <div className="title-art" aria-hidden><TitleArt /></div>
      <div className="title-copy">
        <p className="kicker">{PLACE}</p>
        <h1 className="logo">{GAME_NAME}</h1>
        <p className="tagline">{TAGLINE}</p>
        <p className="subject"><span>{SUBJECT_LABEL}</span> {SUBJECT}</p>
      </div>
      <GameMenu className="title-menu" card={false} title={GAME_NAME} tagline={TAGLINE} best={best} howTo={HOW}
        powerUps={POWER_UPS} onPlay={start} wallet>
        {LEVELS && <fieldset className="levels">
          <legend>Opponent</legend>
          {LEVEL_NAMES.map((name, i) => <label key={name} data-on={level === i}>
            <input type="radio" name="level" checked={level === i} onChange={() => { setLevel(i); sound.tap(); }} />{name}
          </label>)}
        </fieldset>}
        <button type="button" className="sheet-open" onClick={() => setSheet(true)}><Trophy size={16} aria-hidden /> Leaderboard</button>
      </GameMenu>
    </div>}
    {screen === "paused" && <div className="scrim"><section className="pause-panel" aria-label="Pause menu">
      <h2>{PAUSE_TITLE}</h2>
      <p>{status || "Your place is saved for this round."}</p>
      <button type="button" className="primary" onClick={() => go("playing")} ref={resumeFocus}>Resume</button>
      {abandon && <button type="button" onClick={abandon}>{GAME_ID === "chess" ? "Resign" : "End session"}</button>}
    </section></div>}
    {screen === "over" && <div className="scrim over">
      {result.fresh && <Confetti />}
      <GameOver score={result.score} best={best} onAgain={start} shareText={"I scored " + result.score + " in " + GAME_NAME + "."}>
        {result.note && <p className="result-note">{result.note}</p>}
        <PostScore board={board} score={result.score} extra={result.note} />
        <Leaderboard className="rankings" board={board} title="Campus leaderboard" />
      </GameOver>
    </div>}
    {sheet && <div className="scrim" onClick={() => setSheet(false)}>
      <section className="sheet" role="dialog" aria-label="Campus leaderboard" onClick={(event) => event.stopPropagation()}>
        <button type="button" className="sheet-close" aria-label="Close leaderboard" onClick={() => setSheet(false)} autoFocus><X size={18} aria-hidden /></button>
        <Leaderboard className="rankings" board={board} title="Campus leaderboard" />
      </section>
    </div>}
  </main>;
}
