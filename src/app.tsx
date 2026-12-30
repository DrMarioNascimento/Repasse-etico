import { useEffect, useRef, useState, type CSSProperties, type PointerEvent, type ReactNode } from "react";
import { Minus, Pause, Play, Plus, SkipForward } from "lucide-react";
import {
  COR,
  createWorld,
  drawGrid,
  drawSpark,
  readHud,
  setCargo,
  setScene,
  stamp,
  step,
  type Cargo,
  type Cell,
  type Hud,
  type Scene,
  type World,
} from "./engine";

// Uma cor por variável, a mesma no card, na conta, na legenda e no gráfico.
const V = {
  silencio: "#b3a394",
  repasse: COR.repasse,
  jaViu: COR.jaViu,
  correcao: COR.correcao,
  lambda: "#ff8a70",
  alpha: "#9db4ff",
  theta: "#c9a6ff",
  ritmo: "#b3a394",
} as const;

const CARGOS: { id: Cargo; label: string }[] = [
  { id: "boato", label: "Boato" },
  { id: "cortesia", label: "Cortesia" },
];
const CENAS: { id: Scene; label: string }[] = [
  { id: "postagem", label: "Postagem" },
  { id: "feed", label: "Feed" },
  { id: "resposta", label: "Resposta" },
];
const PINCEIS: { id: Cell; label: string; cor: string }[] = [
  { id: 1, label: "Repasse", cor: COR.repasse },
  { id: 3, label: "Correção", cor: COR.correcao },
  { id: 2, label: "Já viu", cor: COR.jaViu },
  { id: 0, label: "Apagar", cor: "#4a4035" },
];
const LAMBDAS = [1, 0.5, 0.34];
const ALPHAS = [1, 0.5, 0.34];
const THETAS = [0.25, 0.38, 0.5];
const RITMOS = [
  { ms: 520, label: "Lento" },
  { ms: 280, label: "Normal" },
  { ms: 120, label: "Rápido" },
];

const vizinhos = (v: number) => Math.max(1, Math.round(1 / v));
const virgula = (v: number, casas = 2) => v.toFixed(casas).replace(".", ",");
const cor = (c: string) => ({ "--c": c }) as CSSProperties;

function toneClass(tone: Hud["tone"]) {
  if (tone === "ok") return "bg-teal text-cream";
  if (tone === "warn") return "bg-signal text-night";
  return "bg-rule text-cream";
}

export function App() {
  const worldRef = useRef<World | null>(null);
  if (!worldRef.current) worldRef.current = createWorld();
  const playingRef = useRef(false);
  const zoomRef = useRef(1);
  const ritmoRef = useRef(1);
  const brushRef = useRef<Cell>(1);
  const cellRef = useRef(12);
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sparkRef = useRef<HTMLCanvasElement>(null);

  const [hud, setHud] = useState<Hud>(() => readHud(worldRef.current!));
  const [playing, setPlaying] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [ritmo, setRitmo] = useState(1);
  const [brush, setBrush] = useState<Cell>(1);
  const [, redraw] = useState(0);

  const w = worldRef.current!;

  const publish = () => {
    setHud(readHud(worldRef.current!));
    redraw((n) => n + 1);
  };

  const layout = () => {
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    const spark = sparkRef.current;
    const world = worldRef.current;
    if (!stage || !canvas || !world) return;
    const availW = stage.clientWidth - 24;
    const availH = stage.clientHeight;
    if (availW < 8) return;
    // No zoom 1 a grade inteira cabe na área, na largura e na altura.
    const fit = Math.floor(Math.min(availW / world.cols, availH > 8 ? availH / world.rows : availW / world.cols));
    const cell = Math.round(Math.max(6, fit) * zoomRef.current);
    cellRef.current = cell;
    const cssW = cell * world.cols;
    const cssH = cell * world.rows;
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    canvas.style.width = `${cssW}px`;
    canvas.style.height = `${cssH}px`;
    const bw = Math.floor(cssW * dpr);
    const bh = Math.floor(cssH * dpr);
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    if (canvas.width !== bw || canvas.height !== bh) {
      canvas.width = bw;
      canvas.height = bh;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.imageSmoothingEnabled = false;
    drawGrid(ctx, world, cell);
    if (spark) {
      const sw = Math.max(8, (spark.parentElement?.clientWidth ?? stage.clientWidth) - 32);
      const sh = 44;
      spark.style.width = `${sw}px`;
      spark.style.height = `${sh}px`;
      const sbw = Math.floor(sw * dpr);
      const sbh = Math.floor(sh * dpr);
      if (spark.width !== sbw || spark.height !== sbh) {
        spark.width = sbw;
        spark.height = sbh;
      }
      const sctx = spark.getContext("2d");
      if (sctx) {
        sctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        drawSpark(sctx, world, sw, sh);
      }
    }
  };

  useEffect(() => {
    const stage = stageRef.current;
    const obs = new ResizeObserver(() => layout());
    if (stage) obs.observe(stage);
    layout();
    let raf = 0;
    let last = performance.now();
    let acc = 0;
    let hudAcc = 0;
    const loop = (now: number) => {
      const dt = Math.min(100, now - last);
      last = now;
      const world = worldRef.current;
      if (world && playingRef.current) {
        acc += dt;
        const ms = RITMOS[ritmoRef.current]!.ms;
        let guard = 0;
        while (acc >= ms && guard < 4) {
          acc -= ms;
          step(world);
          guard += 1;
        }
        hudAcc += dt;
        if (hudAcc > 200) {
          hudAcc = 0;
          setHud(readHud(world));
        }
      }
      layout();
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      obs.disconnect();
    };
  }, []);

  const play = (on: boolean) => {
    playingRef.current = on;
    setPlaying(on);
  };

  const paintAt = (e: PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = Math.floor(((e.clientX - rect.left) / rect.width) * w.cols);
    const y = Math.floor(((e.clientY - rect.top) / rect.height) * w.rows);
    stamp(w, x, y, brushRef.current);
    publish();
    layout();
  };

  const changeZoom = (dir: number) => {
    const next = Math.min(2, Math.max(1, Math.round((zoomRef.current + dir * 0.5) * 10) / 10));
    zoomRef.current = next;
    setZoom(next);
    layout();
  };

  const boato = w.cargo === "boato";

  return (
    <main className="flex h-dvh justify-center overflow-hidden bg-night text-cream">
      <div className="flex h-full min-h-0 w-full max-w-[440px] flex-col bg-night">
        <header className="shrink-0 px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-2">
          <div className="flex items-baseline justify-between gap-3">
            <h1 className="font-display text-2xl leading-none tracking-tight">Repasse ético</h1>
            <p className="text-xs tabular-nums text-quiet">geração {hud.gen}</p>
          </div>
          <p className="mt-1 min-h-[2.75em] text-sm leading-snug text-quiet max-[340px]:min-h-[4.125em]">{hud.goal}</p>
        </header>

        <nav className="flex shrink-0 gap-2 px-4 pb-2" aria-label="O que está sendo repassado">
          {CARGOS.map((c) => (
            <button
              key={c.id}
              type="button"
              aria-pressed={w.cargo === c.id}
              onClick={() => {
                setCargo(w, c.id);
                play(false);
                publish();
              }}
              className={"h-11 flex-1 rounded-full text-sm font-semibold " + (w.cargo === c.id ? "bg-cream text-night" : "bg-sheet text-cream")}
            >
              {c.label}
            </button>
          ))}
        </nav>

        <div className="relative flex min-h-36 flex-1 flex-col">
        <div ref={stageRef} className="flex min-h-0 flex-1 items-center justify-center overflow-auto px-3">
          <canvas
            ref={canvasRef}
            className="rep-grade touch-none"
            role="application"
            aria-label="grade. Arraste para pintar."
            onPointerDown={(e) => {
              if (e.button !== 0 && e.pointerType === "mouse") return;
              e.currentTarget.setPointerCapture(e.pointerId);
              paintAt(e);
            }}
            onPointerMove={(e) => {
              if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
              paintAt(e);
            }}
          />
        </div>
          <div className="absolute right-2 bottom-1 flex flex-col gap-2">
            <button
              type="button"
              aria-label="Aumentar zoom"
              disabled={zoom >= 2}
              onClick={() => changeZoom(1)}
              className="flex h-10 w-10 items-center justify-center rounded-full bg-sheet text-cream disabled:opacity-40"
            >
              <Plus size={18} />
            </button>
            <button
              type="button"
              aria-label="Reduzir zoom"
              disabled={zoom <= 1}
              onClick={() => changeZoom(-1)}
              className="flex h-10 w-10 items-center justify-center rounded-full bg-sheet text-cream disabled:opacity-40"
            >
              <Minus size={18} />
            </button>
          </div>
        </div>

        <div className="shrink-0 px-4 pt-2">
          <canvas ref={sparkRef} className="rep-grafico block w-full rounded-lg" aria-hidden="true" />
          <ul className="mt-1 flex h-4 items-center gap-x-4 text-xs text-quiet" aria-label="Curvas do gráfico">
            <Item cor={V.repasse}>Repassando</Item>
            <Item cor={V.jaViu}>Já viram ou corrigiram</Item>
          </ul>
        </div>

        <section className="max-h-[40dvh] min-h-24 shrink overflow-y-auto border-t border-rule bg-sheet px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] mt-2">
          <p role="status" className={`rep-estado mb-2 flex h-9 items-center justify-center rounded-full px-3 text-sm font-semibold ${toneClass(hud.tone)}`}>
            {hud.status}
          </p>

          <dl className="mb-3 grid grid-cols-4 gap-2">
            <Card label="Silêncio" value={hud.silent} c={V.silencio} />
            <Card label="Repasse" value={hud.spreading} c={V.repasse} />
            <Card label="Já viram" value={hud.seen} c={V.jaViu} />
            <Card label="Correção" value={hud.correction} c={V.correcao} />
          </dl>

          <div className="rep-conta mb-3">
            {boato ? (
              <>
                <p className="rep-formula">
                  Δ = <b style={cor(V.lambda)}>λ</b> · <b style={cor(V.silencio)}>silêncio</b> · <b style={cor(V.repasse)}>repasse</b> −{" "}
                  <b style={cor(V.alpha)}>α</b> · <b style={cor(V.repasse)}>repasse</b> · <b style={cor(V.jaViu)}>já sabem</b>
                </p>
                <p className="rep-vivo">
                  agora <b style={cor(V.lambda)}>+{virgula(hud.rise, 1)}</b> e <b style={cor(V.alpha)}>−{virgula(hud.fall, 1)}</b> por passo
                </p>
              </>
            ) : (
              <>
                <p className="rep-formula">
                  passa se <b style={cor(V.repasse)}>vizinhos repassando</b> ÷ vizinhança ≥ <b style={cor(V.theta)}>θ</b>
                </p>
                <p className="rep-vivo">
                  agora <b style={cor(V.theta)}>θ = {virgula(w.theta)}</b> · vizinhança de {w.alcance ? "até 10" : "até 8"}
                </p>
              </>
            )}
          </div>

          <div className="mb-3 flex items-center gap-2">
            <button
              type="button"
              onClick={() => play(!playing)}
              className="flex h-11 flex-1 items-center justify-center gap-2 rounded-full bg-signal text-sm font-semibold text-night"
            >
              {playing ? <Pause size={18} /> : <Play size={18} />}
              {playing ? "Pausa" : "Seguir"}
            </button>
            <button
              type="button"
              aria-label="Um passo"
              onClick={() => {
                step(w);
                play(false);
                publish();
              }}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-night text-cream"
            >
              <SkipForward size={18} />
            </button>
            <button
              type="button"
              aria-label={`Ritmo: ${RITMOS[ritmo]!.label}. Toque para mudar.`}
              onClick={() => {
                const next = (ritmo + 1) % RITMOS.length;
                ritmoRef.current = next;
                setRitmo(next);
              }}
              className="h-11 w-[5.25rem] shrink-0 rounded-full bg-night text-sm text-cream"
            >
              {RITMOS[ritmo]!.label}
            </button>
          </div>

          <Grupo titulo="Cena">
            {CENAS.map((c) => (
              <Opcao
                key={c.id}
                ativo={boato && w.scene === c.id}
                onClick={() => {
                  setScene(w, c.id);
                  play(false);
                  publish();
                }}
              >
                {c.label}
              </Opcao>
            ))}
          </Grupo>

          <Grupo titulo="Quem cada pessoa vê">
            <Opcao
              ativo={w.alcance === 0}
              onClick={() => {
                w.alcance = 0;
                publish();
              }}
            >
              Círculo
            </Opcao>
            <Opcao
              ativo={w.alcance === 1}
              onClick={() => {
                w.alcance = 1;
                publish();
              }}
            >
              Algoritmo
            </Opcao>
          </Grupo>

          <Grupo titulo="λ · vizinhos repassando para repetir" c={V.lambda} apagado={!boato}>
            {LAMBDAS.map((v) => (
              <Opcao
                key={v}
                c={V.lambda}
                disabled={!boato}
                ativo={boato && w.lambda === v}
                onClick={() => {
                  w.lambda = v;
                  publish();
                }}
              >
                {vizinhos(v)} viz.
              </Opcao>
            ))}
          </Grupo>

          <Grupo titulo="α · vizinhos que já sabem para calar" c={V.alpha} apagado={!boato}>
            {ALPHAS.map((v) => (
              <Opcao
                key={v}
                c={V.alpha}
                disabled={!boato}
                ativo={boato && w.alpha === v}
                onClick={() => {
                  w.alpha = v;
                  publish();
                }}
              >
                {vizinhos(v)} viz.
              </Opcao>
            ))}
          </Grupo>

          <Grupo titulo="θ · parte da vizinhança para aderir" c={V.theta} apagado={boato}>
            {THETAS.map((v) => (
              <Opcao
                key={v}
                c={V.theta}
                disabled={boato}
                ativo={!boato && w.theta === v}
                onClick={() => {
                  w.theta = v;
                  publish();
                }}
              >
                {virgula(v)}
              </Opcao>
            ))}
          </Grupo>

          <Grupo titulo="Pincel · toque ou arraste na grade">
            {PINCEIS.map((p) => (
              <Opcao
                key={p.id}
                pequeno
                ativo={brush === p.id}
                onClick={() => {
                  brushRef.current = p.id;
                  setBrush(p.id);
                }}
              >
                <Bola cor={p.cor} />
                {p.label}
              </Opcao>
            ))}
          </Grupo>

          <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-quiet">
            <Item cor="#4a4035">Silêncio</Item>
            <Item cor={V.repasse}>Repasse</Item>
            <Item cor={V.jaViu}>Já viu</Item>
            <Item cor={V.correcao}>Correção</Item>
          </ul>

          <aside className="rep-guia mt-3" aria-label="Como interpretar">
            <h2>Como interpretar</h2>
            <ul>
              {boato ? (
                <>
                  <li>Cada quadradinho é uma pessoa. Ela só enxerga quem está em volta.</li>
                  <li>Quem está em silêncio repete o boato quando vê vizinhos repassando. Quem repassa se cala quando percebe que os vizinhos já sabem.</li>
                  <li>A correção passa de vizinho em vizinho, mas só chega a quem ainda está em silêncio.</li>
                  <li>Na conta, “já sabem” soma quem repassa, quem já viu e quem corrigiu.</li>
                </>
              ) : (
                <>
                  <li>Cada quadradinho é uma pessoa. Ela só adere quando uma parte da vizinhança já aderiu.</li>
                  <li>No Círculo a vizinhança tem até 8 pessoas. No Algoritmo entram mais 2, de longe.</li>
                  <li>Com mais gente à vista, a mesma quantidade de vizinhos pesa menos na divisão.</li>
                </>
              )}
              <li>O gráfico mostra a parte da grade em cada estado, geração por geração.</li>
            </ul>
          </aside>

          <p className="mt-3 text-center text-xs text-quiet">Modelo de propagação, não um veredito.</p>
        </section>
      </div>
    </main>
  );
}

function Card({ label, value, c }: { label: string; value: number; c: string }) {
  return (
    <div className="rep-card" style={cor(c)}>
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}

function Grupo({ titulo, c, apagado, children }: { titulo: string; c?: string; apagado?: boolean; children: ReactNode }) {
  return (
    <div className={"mb-3 " + (apagado ? "opacity-40" : "")}>
      <p className="mb-1.5 flex items-center gap-1.5 text-xs text-quiet">
        {c && <Bola cor={c} />}
        {titulo}
      </p>
      <div className="flex gap-2">{children}</div>
    </div>
  );
}

function Opcao({
  ativo,
  disabled,
  pequeno,
  c,
  onClick,
  children,
}: {
  ativo: boolean;
  disabled?: boolean;
  pequeno?: boolean;
  c?: string;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={ativo}
      disabled={disabled}
      onClick={onClick}
      style={c ? cor(c) : undefined}
      className={
        "flex h-11 min-w-0 flex-1 items-center justify-center gap-1 rounded-full px-1 " +
        (pequeno ? "text-xs " : "text-sm ") +
        (ativo ? (c ? "rep-ativo-cor font-semibold text-night" : "bg-signal font-semibold text-night") : "bg-night text-cream")
      }
    >
      {children}
    </button>
  );
}

function Item({ cor: c, children }: { cor: string; children: ReactNode }) {
  return (
    <li className="flex items-center gap-1.5 whitespace-nowrap">
      <Bola cor={c} />
      {children}
    </li>
  );
}

function Bola({ cor: c }: { cor: string }) {
  return <span className="rep-bola" style={cor(c)} aria-hidden="true" />;
}
