import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Dices, Hand, Minus, Pause, Play, Plus, RotateCcw, SkipForward } from "lucide-react";
import { useMapa } from "./mapa";
import {
  COR,
  EMOCOES,
  comoBoato,
  createWorld,
  drawGrid,
  drawR,
  drawSpark,
  ensaio,
  gentileza,
  readHud,
  recomecar,
  reforco,
  setScene,
  setTipo,
  sortear,
  stamp,
  step,
  type Cell,
  type Emocao,
  type Ensaio,
  type Hud,
  type Scene,
  type Tipo,
  type World,
} from "./engine";

// Uma cor por variável, a mesma no card, na conta, na legenda e no gráfico.
const V = {
  silencio: "#b3a394",
  repasse: COR.repasse,
  jaViu: COR.jaViu,
  correcao: COR.correcao,
  beta: "#ff8a70",
  alpha: "#9db4ff",
  theta: "#c9a6ff",
  mensagem: "#ff9ad5",
  lembrete: "#5fc4ff",
  espiral: "#4fd6a0",
  ponte: COR.ponte,
  alcance: COR.alcance,
} as const;

const TIPOS: { id: Tipo; label: string }[] = [
  { id: "neutra", label: "Boato" },
  { id: "moral", label: "Indignação" },
  { id: "emocao", label: "Emoção" },
  { id: "aviso", label: "Aviso" },
  { id: "gentileza", label: "Gentileza" },
  { id: "reforco", label: "Reforço" },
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
const BETAS = [1, 0.5, 0.3, 0.2];
const ALPHAS = [1, 0.5, 0.25];
const THETAS = [0.25, 0.38, 0.5];
const PALAVRAS = [0, 1, 2, 3];
const SENTIR: { id: Emocao; label: string }[] = [
  { id: "raiva", label: "Raiva" },
  { id: "admiracao", label: "Admiração" },
  { id: "ansiedade", label: "Ansiedade" },
  { id: "tristeza", label: "Tristeza" },
];
const ATRASOS = [2, 5, 10];
const PONTES = [1, 0.5, 0.1];
const RITMOS = [
  { ms: 520, label: "Lento" },
  { ms: 280, label: "Normal" },
  { ms: 120, label: "Rápido" },
];

const virgula = (v: number, casas = 2) => v.toFixed(casas).replace(".", ",");
const pc = (v: number) => `${Math.round(v * 100)}%`;
const sinal = (f: number) => `${f >= 1 ? "+" : "−"}${Math.abs(Math.round((f - 1) * 100))}%`;
const cor = (c: string) => ({ "--c": c }) as CSSProperties;

function toneClass(tone: Hud["tone"]) {
  if (tone === "ok") return "bg-teal text-cream";
  if (tone === "warn") return "bg-signal text-night";
  return "bg-rule text-cream";
}

function guia(w: World): string[] {
  const base = "Cada quadradinho é uma pessoa. Ela só enxerga quem está em volta.";
  const sorte = "Cada contato é um sorteio: por isso duas rodadas iguais podem terminar diferentes. Olhe a tendência em 30 rodadas.";
  const r = "R é quantas pessoas novas cada pessoa que repassava alcançou. Acima de 1 a mensagem cresce; abaixo de 1 ela murcha.";
  if (reforco(w)) {
    return [
      "Cada quadradinho é uma pessoa. Ela só adere quando uma parte da vizinhança já aderiu.",
      "No Círculo a vizinhança tem até 8 pessoas. No Algoritmo entram mais 2, de longe.",
      "Com mais gente à vista, a mesma quantidade de vizinhos pesa menos na divisão.",
      r,
    ];
  }
  if (gentileza(w)) {
    return [
      base,
      "Quem recebe um gesto repete o gesto uma vez, com quem está perto.",
      "A influência do primeiro gesto vai até o terceiro passo. Depois disso, some.",
      r,
    ];
  }
  const meio =
    w.tipo === "moral"
      ? "Cada palavra de indignação soma 20% à chance. Com duas bolhas, esse ganho só vale dentro do próprio grupo."
      : w.tipo === "emocao"
        ? "Raiva, admiração e ansiedade agitam e fazem repassar mais. Tristeza desanima e faz repassar menos."
        : w.tipo === "aviso"
          ? "O aviso corre do mesmo jeito que o boato. A grade mostra o alcance; se o aviso é justo, quem decide é você."
          : "Quem está em silêncio pode repetir o boato quando vê alguém repassando. Quem repassa se cala ao perceber que os vizinhos já sabem.";
  return [base, meio, "A correção passa de vizinho em vizinho, mas só chega a quem ainda está em silêncio.", sorte, r];
}

export function App() {
  const worldRef = useRef<World | null>(null);
  if (!worldRef.current) worldRef.current = createWorld();
  const playingRef = useRef(false);
  const mapaRef = useRef<ReturnType<typeof useMapa> | null>(null);
  const ritmoRef = useRef(1);
  const brushRef = useRef<Cell>(1);
  const cellRef = useRef(12);
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sparkRef = useRef<HTMLCanvasElement>(null);
  const rRef = useRef<HTMLCanvasElement>(null);

  const [hud, setHud] = useState<Hud>(() => readHud(worldRef.current!));
  const [playing, setPlaying] = useState(false);
  const [ritmo, setRitmo] = useState(1);
  const [brush, setBrush] = useState<Cell>(1);
  const [trinta, setTrinta] = useState<Ensaio | null>(null);
  const [, redraw] = useState(0);

  const w = worldRef.current!;

  const publish = () => {
    setHud(readHud(worldRef.current!));
    redraw((n) => n + 1);
  };

  const pinta = (canvas: HTMLCanvasElement | null, sw: number, sh: number, dpr: number, desenha: (c: CanvasRenderingContext2D) => void) => {
    if (!canvas) return;
    canvas.style.width = `${sw}px`;
    canvas.style.height = `${sh}px`;
    const bw = Math.floor(sw * dpr);
    const bh = Math.floor(sh * dpr);
    if (canvas.width !== bw || canvas.height !== bh) {
      canvas.width = bw;
      canvas.height = bh;
    }
    const c = canvas.getContext("2d");
    if (!c) return;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    desenha(c);
  };

  const layout = () => {
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    const spark = sparkRef.current;
    const rc = rRef.current;
    const world = worldRef.current;
    if (!stage || !canvas || !world) return;
    // No zoom mínimo a grade inteira cabe na área; daí em diante é como um mapa.
    const lugar = mapaRef.current?.place();
    if (!lugar) return;
    const cell = lugar.cell;
    cellRef.current = cell;
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    pinta(canvas, lugar.width, lugar.height, dpr, (ctx) => {
      ctx.imageSmoothingEnabled = false;
      drawGrid(ctx, world, cell);
    });
    if (spark) {
      const sw = Math.max(8, (spark.parentElement?.clientWidth ?? stage.clientWidth) - 32);
      pinta(spark, sw, 84, dpr, (c) => drawSpark(c, world, sw, 84));
    }
    if (rc) {
      const rw = Math.max(8, rc.parentElement?.clientWidth ?? 120);
      pinta(rc, rw, 52, dpr, (c) => drawR(c, world, rw, 52));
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

  /** muda uma variável sem voltar ao começo */
  const ajusta = (f: () => void) => {
    f();
    setTrinta(null);
    publish();
  };
  /** muda algo que exige voltar ao começo da cena */
  const volta = (f: () => void) => {
    f();
    play(false);
    setTrinta(null);
    publish();
  };

  const mapa = useMapa({
    stageRef,
    canvasRef,
    dims: () => worldRef.current,
    onPaint: (casa) => {
      stamp(w, casa.x, casa.y, brushRef.current);
      publish();
      layout();
    },
    onView: () => layout(),
  });
  mapaRef.current = mapa;

  const ref = reforco(w);
  const gen = gentileza(w);
  const boato = comoBoato(w);
  const moral = w.tipo === "moral";
  const emo = w.tipo === "emocao";
  const resposta = boato && w.scene === "resposta";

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

        <nav className="grid shrink-0 grid-cols-3 gap-1.5 px-4 pb-2" aria-label="O que está sendo repassado">
          {TIPOS.map((t) => (
            <button
              key={t.id}
              type="button"
              aria-pressed={w.tipo === t.id}
              onClick={() => volta(() => setTipo(w, t.id))}
              className={"rep-tipo h-9 rounded-full text-sm font-semibold " + (w.tipo === t.id ? "bg-cream text-night" : "bg-sheet text-cream")}
            >
              {t.label}
            </button>
          ))}
        </nav>

        <div className="flex min-h-36 flex-1 items-stretch gap-1 pr-2 pl-1">
          <div ref={stageRef} className="rep-mapa relative min-w-0 flex-1 touch-none overflow-hidden" {...mapa.eventos}>
            <canvas
              ref={canvasRef}
              className="rep-grade absolute top-0 left-0"
              role="application"
              aria-label={mapa.mover ? "grade. Arraste para mover." : "grade. Arraste para pintar. Use dois dedos para aproximar e mover."}
            />
          </div>
          <div className="flex shrink-0 flex-col items-center justify-center gap-2">
            <button type="button" onClick={mapa.aproxima} disabled={mapa.limite === "max"} aria-label="Aproximar" className="flex h-10 w-10 items-center justify-center rounded-full bg-sheet text-cream disabled:opacity-40">
              <Plus size={18} />
            </button>
            <button type="button" onClick={mapa.afasta} disabled={mapa.limite === "min"} aria-label="Afastar" className="flex h-10 w-10 items-center justify-center rounded-full bg-sheet text-cream disabled:opacity-40">
              <Minus size={18} />
            </button>
            <button
              type="button"
              onClick={mapa.alternaMover}
              aria-pressed={mapa.mover}
              aria-label="Mover a grade com um dedo"
              className={"flex h-10 w-10 items-center justify-center rounded-full " + (mapa.mover ? "bg-signal text-night" : "bg-sheet text-cream")}
            >
              <Hand size={18} />
            </button>
          </div>
        </div>

        <div className="shrink-0 px-4 pt-2">
          <canvas ref={sparkRef} className="rep-grafico block w-full rounded-lg" aria-hidden="true" />
          <ul className="mt-1 flex h-4 items-center gap-x-3 text-xs text-quiet" aria-label="Curvas do gráfico: em cima, quem já viu ou corrigiu; embaixo, quem está repassando">
            <Item cor={V.jaViu}>↑ já viram ou corrigiram</Item>
            <Item cor={V.repasse}>↓ repassando</Item>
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

          <div className="rep-alcance mb-3" style={cor(V.alcance)} aria-label="Número de alcance">
            <div className="rep-alcance-num">
              <span>Alcance R</span>
              <b data-r>{hud.r === null ? "–" : virgula(hud.r, 1)}</b>
            </div>
            <div className="min-w-0 flex-1">
              <canvas ref={rRef} className="block rounded-md" aria-hidden="true" />
              <p className="rep-alcance-nota">linha tracejada: R = 1</p>
            </div>
          </div>

          <p className="rep-recebeu mb-3" data-recebeu>
            {w.bolhas ? (
              <>
                Receberam: grupo da esquerda <b>{Math.round(hud.recebeuA * 128)} de 128</b> · grupo da direita <b>{Math.round(hud.recebeuB * 112)} de 112</b>
              </>
            ) : (
              <>
                Receberam a mensagem: <b>{Math.round(hud.recebeu * hud.total)} de {hud.total}</b> pessoas
              </>
            )}
          </p>

          <div className="rep-conta mb-3">
            {ref ? (
              <>
                <p className="rep-formula">
                  adere se <b style={cor(V.repasse)}>vizinhos repassando</b> ÷ vizinhança ≥ <b style={cor(V.theta)}>θ</b>, com chance <b style={cor(V.beta)}>β</b>
                </p>
                <p className="rep-vivo">
                  agora <b style={cor(V.theta)}>θ = {virgula(w.theta)}</b> · <b style={cor(V.beta)}>β = {pc(w.beta)}</b> · vizinhança de {w.alcance ? "até 10" : "até 8"}
                </p>
              </>
            ) : gen ? (
              <>
                <p className="rep-formula">
                  cada gesto passa adiante com chance <b style={cor(V.beta)}>β</b>, por até <b style={cor(V.mensagem)}>3 passos</b>
                </p>
                <p className="rep-vivo">
                  agora <b style={cor(V.beta)}>{pc(hud.pDentro)}</b> por contato
                </p>
              </>
            ) : (
              <>
                <p className="rep-formula">
                  chance por contato = <b style={cor(V.beta)}>β</b> × <b style={cor(V.mensagem)}>mensagem</b> × <b style={cor(V.lembrete)}>lembrete</b> ×{" "}
                  <b style={cor(V.ponte)}>ponte</b>
                </p>
                <p className="rep-vivo">
                  agora <b style={cor(V.beta)}>{pc(hud.pDentro)}</b> por contato
                  {w.bolhas ? (
                    <>
                      {" "}
                      · entre bolhas <b style={cor(V.ponte)}>{pc(hud.pFora)}</b>
                    </>
                  ) : null}
                </p>
              </>
            )}
          </div>

          <div className="mb-2 flex items-center gap-2">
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

          <div className="mb-1.5 flex gap-2">
            <button type="button" onClick={() => volta(() => recomecar(w))} className="flex h-11 min-w-0 flex-1 items-center justify-center gap-1 rounded-full bg-night text-xs text-cream">
              <RotateCcw size={15} />
              Repetir
            </button>
            <button type="button" onClick={() => volta(() => sortear(w))} className="flex h-11 min-w-0 flex-1 items-center justify-center gap-1 rounded-full bg-night text-xs text-cream">
              <Dices size={15} />
              Sortear outra
            </button>
            <button
              type="button"
              onClick={() => {
                play(false);
                setTrinta(ensaio(w, 30));
              }}
              className="flex h-11 min-w-0 flex-1 items-center justify-center rounded-full bg-night text-xs text-cream"
            >
              Rodar 30 vezes
            </button>
          </div>
          <p className="rep-trinta mb-3" data-trinta>
            {trinta ? (
              <>
                Em 30 rodadas: em média <b>{Math.round(trinta.media * hud.total)} de {hud.total}</b> pessoas receberam (de {Math.round(trinta.min * hud.total)} a {Math.round(trinta.max * hud.total)})
              </>
            ) : (
              "Repetir refaz a mesma rodada. Sortear outra muda a sorte."
            )}
          </p>

          <Grupo titulo="Cena" apagado={ref}>
            {CENAS.map((c) => (
              <Opcao key={c.id} ativo={!ref && w.scene === c.id} onClick={() => volta(() => setScene(w, c.id))}>
                {c.label}
              </Opcao>
            ))}
          </Grupo>

          <Grupo titulo="Quem cada pessoa vê">
            <Opcao ativo={w.alcance === 0} onClick={() => ajusta(() => (w.alcance = 0))}>
              Círculo
            </Opcao>
            <Opcao ativo={w.alcance === 1} onClick={() => ajusta(() => (w.alcance = 1))}>
              Algoritmo
            </Opcao>
          </Grupo>

          <Grupo titulo="β · chance de repassar a cada contato" c={V.beta}>
            {BETAS.map((v) => (
              <Opcao key={v} c={V.beta} ativo={w.beta === v} onClick={() => ajusta(() => (w.beta = v))}>
                {pc(v)}
              </Opcao>
            ))}
          </Grupo>

          <Grupo titulo="α · chance de se calar ao ver quem já sabe" c={V.alpha} apagado={!boato}>
            {ALPHAS.map((v) => (
              <Opcao key={v} c={V.alpha} disabled={!boato} ativo={boato && w.alpha === v} onClick={() => ajusta(() => (w.alpha = v))}>
                {pc(v)}
              </Opcao>
            ))}
          </Grupo>

          <Grupo titulo="θ · parte da vizinhança para aderir" c={V.theta} apagado={!ref}>
            {THETAS.map((v) => (
              <Opcao key={v} c={V.theta} disabled={!ref} ativo={ref && w.theta === v} onClick={() => ajusta(() => (w.theta = v))}>
                {virgula(v)}
              </Opcao>
            ))}
          </Grupo>

          <Grupo titulo="Palavras de indignação na mensagem · +20% cada" c={V.mensagem} apagado={!moral}>
            {PALAVRAS.map((v) => (
              <Opcao key={v} c={V.mensagem} disabled={!moral} ativo={moral && w.palavras === v} onClick={() => ajusta(() => (w.palavras = v))}>
                {v}
              </Opcao>
            ))}
          </Grupo>

          <Grupo titulo="Emoção que a mensagem provoca" c={V.mensagem} apagado={!emo}>
            {SENTIR.map((e) => (
              <Opcao key={e.id} pequeno dupla c={V.mensagem} disabled={!emo} ativo={emo && w.emocao === e.id} onClick={() => ajusta(() => (w.emocao = e.id))}>
                <span>{e.label}</span>
                <span className="tabular-nums">{sinal(EMOCOES[e.id])}</span>
              </Opcao>
            ))}
          </Grupo>

          <Grupo titulo="Freios" apagado={!boato}>
            <Opcao pequeno c={V.lembrete} disabled={!boato} ativo={boato && w.lembrete === 1} onClick={() => ajusta(() => (w.lembrete = w.lembrete ? 0 : 1))}>
              Lembrete de conferir · −10%
            </Opcao>
            <Opcao pequeno c={V.espiral} disabled={!boato} ativo={boato && w.espiral === 1} onClick={() => volta(() => ((w.espiral = w.espiral ? 0 : 1), recomecar(w)))}>
              Espiral do silêncio
            </Opcao>
          </Grupo>

          <Grupo titulo="Correção chega depois de (na cena Resposta)" c={V.correcao} apagado={!resposta}>
            {ATRASOS.map((v) => (
              <Opcao key={v} c={V.correcao} disabled={!resposta} ativo={resposta && w.atraso === v} onClick={() => volta(() => ((w.atraso = v), recomecar(w)))}>
                {v} passos
              </Opcao>
            ))}
          </Grupo>

          <Grupo titulo="Grupos">
            <Opcao ativo={w.bolhas === 0} onClick={() => ajusta(() => (w.bolhas = 0))}>
              Um grupo só
            </Opcao>
            <Opcao ativo={w.bolhas === 1} onClick={() => ajusta(() => (w.bolhas = 1))}>
              Duas bolhas
            </Opcao>
          </Grupo>

          <Grupo titulo="Ponte · quanto da chance passa de uma bolha para a outra" c={V.ponte} apagado={!w.bolhas}>
            {PONTES.map((v) => (
              <Opcao key={v} c={V.ponte} disabled={!w.bolhas} ativo={w.bolhas === 1 && w.ponte === v} onClick={() => ajusta(() => (w.ponte = v))}>
                {pc(v)}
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
            <Item cor={V.alcance}>Alcance R</Item>
          </ul>

          <aside className="rep-guia mt-3" aria-label="Como interpretar">
            <h2>Como interpretar</h2>
            <ul>
              {guia(w).map((t) => (
                <li key={t}>{t}</li>
              ))}
              {boato && w.espiral ? <li>Na espiral do silêncio, quem ouve só repete se vê pelo menos duas pessoas repassando. Sem esse apoio, ouve e se cala.</li> : null}
              <li>O gráfico de cima conta pessoas, geração por geração. Ele tem um corte: a faixa de cima vai de 0 a 240; a de baixo tem escala própria, para a curva de quem repassa não sumir.</li>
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
  dupla,
  c,
  onClick,
  children,
}: {
  ativo: boolean;
  disabled?: boolean;
  pequeno?: boolean;
  dupla?: boolean;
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
        "flex h-11 min-w-0 flex-1 items-center justify-center rounded-full px-1 leading-tight " +
        (dupla ? "flex-col " : "gap-1 ") +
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
