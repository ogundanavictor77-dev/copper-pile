import { useEffect, useRef, useState } from "react";
import { GameCanvas, type Frame } from "./game/GameCanvas";
import { declareGame, probe, spawned } from "./game/probe";
import { Chrome, useSession } from "./play/chrome";
import { Fx } from "./play/fx";
import { GAME_NAME, HOW } from "./play/identity";
import { WIDTH, HEIGHT, catalogue, fresh, step, draw, hud, song } from "./play/engine";

declareGame({ style: "action", ...catalogue });

function readAccent() {
  const root = document.querySelector(".daily");
  return root ? getComputedStyle(root).getPropertyValue("--signal").trim() || "#ffd179" : "#ffd179";
}

export default function App() {
  const session = useSession(song);
  const run = useRef<ReturnType<typeof fresh>>(fresh());
  const fx = useRef(new Fx());
  const accent = useRef("#ffd179");
  const idle = useRef(0);
  const [view, setView] = useState({ score: 0, detail: HOW[0], chips: "" });
  const shown = useRef(view);

  useEffect(() => { accent.current = readAccent(); }, []);

  function start() {
    run.current = fresh();
    fx.current.reset();
    accent.current = readAccent();
    shown.current = { score: 0, detail: HOW[0], chips: "" };
    setView(shown.current);
    session.start();
  }

  function frame({ ctx, input, dt }: Frame) {
    const game = run.current;
    if (session.active.current !== "playing") return;
    game.t += dt;
    step(game, input, dt, fx.current, (kind: string) => spawned(kind));
    fx.current.update(dt);
    const score = Math.floor(game.score);
    const chips = hud(game);
    if (shown.current.score !== score || shown.current.detail !== game.detail || shown.current.chips !== chips) {
      shown.current = { score, detail: game.detail, chips };
      setView(shown.current);
    }
    probe(score, game.x, game.y, game.speed);
    fx.current.begin(ctx);
    draw(ctx, game, accent.current, game.t);
    fx.current.end(ctx, WIDTH, HEIGHT);
    if (game.over) session.finish(score, game.over);
  }

  function idleFrame({ ctx, dt }: Frame) {
    idle.current += dt;
    fx.current.update(dt);
    fx.current.begin(ctx);
    draw(ctx, run.current, accent.current, idle.current);
    fx.current.end(ctx, WIDTH, HEIGHT);
  }

  const aspect = (WIDTH / HEIGHT).toFixed(4);
  return <Chrome session={session} start={start} score={view.score} status={view.detail} arcade
    hud={view.chips ? <span className="chip">{view.chips}</span> : null}
    abandon={() => session.finish(view.score, "Run ended · " + view.detail)}>
    <GameCanvas width={WIDTH} height={HEIGHT} label={GAME_NAME} controls={[]} maxHeight="100svh"
      className="screen" style={{ maxWidth: "min(100vw, calc(100svh * " + aspect + "))" }}
      paused={session.screen !== "playing"} onFrame={frame} onIdleFrame={idleFrame} />
  </Chrome>;
}
