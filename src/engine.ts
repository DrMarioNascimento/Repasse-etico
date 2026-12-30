// Motor do Repasse ético, modelo de chance.
// Cada contato tem uma chance de passar a mensagem adiante. Os multiplicadores
// de cada tipo de mensagem e de cada freio vêm dos artigos citados na Leitura.
// Com β = 100% e α = 100% o resultado é o mesmo da regra fixa da primeira versão.

export type Tipo = "neutra" | "moral" | "emocao" | "aviso" | "gentileza" | "reforco";
export type Emocao = "raiva" | "admiracao" | "ansiedade" | "tristeza";
export type Scene = "postagem" | "feed" | "resposta";

/** 0 silêncio · 1 repasse · 2 já viu · 3 correção */
export type Cell = 0 | 1 | 2 | 3;

export const COLS = 15;
export const ROWS = 16;
const HIST = 80;
/** primeira coluna do segundo grupo, quando há duas bolhas */
export const DIVISA = 8;
/** Fowler e Christakis (2010): a influência chega a três graus de distância */
export const GRAUS = 3;
/** Brady et al. (2017): +20% de repasse por palavra moral-emocional */
export const POR_PALAVRA = 1.2;
/** Pennycook e Rand (2022), metanálise: −10% de repasse com o lembrete */
export const LEMBRETE = 0.9;
/** Berger e Milkman (2012): mudança por um desvio-padrão de cada emoção */
export const EMOCOES: Record<Emocao, number> = {
  raiva: 1.34,
  admiracao: 1.3,
  ansiedade: 1.21,
  tristeza: 0.84,
};

export type World = {
  cols: number;
  rows: number;
  cells: Uint8Array;
  /** a quantos passos da origem a mensagem chegou (só conta na gentileza) */
  depth: Uint8Array;
  tipo: Tipo;
  scene: Scene;
  beta: number;
  alpha: number;
  theta: number;
  alcance: 0 | 1;
  palavras: number;
  emocao: Emocao;
  lembrete: 0 | 1;
  espiral: 0 | 1;
  bolhas: 0 | 1;
  ponte: number;
  atraso: number;
  seed: number;
  rng: number;
  gen: number;
  hist: number[];
  histSeen: number[];
  histR: number[];
  /** novos repasses por pessoa que repassava no passo anterior */
  r: number | null;
  moved: boolean;
};

export const reforco = (w: World) => w.tipo === "reforco";
export const gentileza = (w: World) => w.tipo === "gentileza";
/** tipos que seguem a conta do boato: repassa e depois se cala */
export const comoBoato = (w: World) => !reforco(w) && !gentileza(w);

function rand(w: World) {
  // mulberry32: a mesma semente repete a mesma rodada
  w.rng = (w.rng + 0x6d2b79f5) | 0;
  let t = w.rng;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export function createWorld(): World {
  const w: World = {
    cols: COLS,
    rows: ROWS,
    cells: new Uint8Array(COLS * ROWS),
    depth: new Uint8Array(COLS * ROWS),
    tipo: "neutra",
    scene: "postagem",
    beta: 1,
    alpha: 1,
    theta: 0.25,
    alcance: 0,
    palavras: 2,
    emocao: "raiva",
    lembrete: 0,
    espiral: 0,
    bolhas: 0,
    ponte: 0.5,
    atraso: 5,
    seed: 2027,
    rng: 0,
    gen: 0,
    hist: [],
    histSeen: [],
    histR: [],
    r: null,
    moved: true,
  };
  recomecar(w);
  return w;
}

/** Volta ao começo da cena, com a mesma semente: a rodada se repete igual. */
export function recomecar(w: World) {
  w.cells.fill(0);
  w.depth.fill(0);
  w.gen = 0;
  w.hist = [];
  w.histSeen = [];
  w.histR = [];
  w.r = null;
  w.moved = true;
  w.rng = w.seed | 0;
  const cx = (w.cols / 2) | 0;
  const cy = (w.rows / 2) | 0;
  const bloco = (x0: number) => {
    for (let y = cy; y <= cy + 1; y++) for (let x = x0; x <= x0 + 1; x++) w.cells[y * w.cols + x] = 1;
  };
  if (reforco(w)) {
    bloco(cx);
  } else if (w.scene === "postagem") {
    if (w.espiral) bloco(cx);
    else w.cells[cy * w.cols + cx] = 1;
  } else if (w.scene === "feed") {
    if (w.espiral) bloco(2);
    else w.cells[cy * w.cols + 2] = 1;
  } else {
    if (w.espiral) bloco(1);
    else w.cells[cy * w.cols + 1] = 1;
    for (let i = 0; i < w.atraso; i++) step(w);
    for (let y = cy - 3; y <= cy + 3; y++) {
      if (y >= 0 && y < w.rows) w.cells[y * w.cols + 9] = 3;
    }
    w.gen = 0;
    w.hist = [];
    w.histSeen = [];
    w.histR = [];
    w.r = null;
    w.moved = true;
  }
  pushHist(w);
}

/** Sorteia outra rodada: mesma cena, outra semente. */
export function sortear(w: World) {
  w.seed = (Math.imul(w.seed, 1664525) + 1013904223) | 0;
  recomecar(w);
}

export function setScene(w: World, scene: Scene) {
  if (reforco(w)) w.tipo = "neutra";
  w.scene = scene;
  w.alcance = scene === "feed" ? 1 : 0;
  recomecar(w);
}

export function setTipo(w: World, tipo: Tipo) {
  w.tipo = tipo;
  w.scene = "postagem";
  w.alcance = 0;
  w.alpha = 1;
  if (tipo === "reforco") {
    w.theta = 0.25;
    w.beta = 1;
  } else if (tipo === "neutra" || tipo === "gentileza") {
    w.beta = 1;
  } else {
    // perto do ponto de virada, onde um multiplicador pequeno muda o desfecho
    w.beta = 0.2;
  }
  recomecar(w);
}

export function stamp(w: World, x: number, y: number, v: Cell) {
  if (x < 0 || y < 0 || x >= w.cols || y >= w.rows) return;
  w.cells[y * w.cols + x] = v;
  w.depth[y * w.cols + x] = 0;
  w.moved = true;
}

const grupo = (x: number) => (x < DIVISA ? 0 : 1);

/** Quanto o tipo de mensagem multiplica a chance (dentro do grupo). */
export function fatorTipo(w: World): number {
  if (w.tipo === "moral") return Math.pow(POR_PALAVRA, w.palavras);
  if (w.tipo === "emocao") return EMOCOES[w.emocao];
  return 1;
}

/** Chance de um contato passar a mensagem adiante. */
export function chanceContato(w: World, entreGrupos: boolean): number {
  let p = w.beta;
  if (w.tipo === "moral") {
    // Brady et al.: o ganho aparece dentro do grupo, não entre grupos
    if (!entreGrupos) p *= Math.pow(POR_PALAVRA, w.palavras);
  } else if (w.tipo === "emocao") {
    // Berger e Milkman medem a mudança nas chances (odds), não na probabilidade
    if (p < 1) {
      const o = (p / (1 - p)) * EMOCOES[w.emocao];
      p = o / (1 + o);
    }
  }
  if (w.lembrete && comoBoato(w)) p *= LEMBRETE;
  if (entreGrupos) p *= w.ponte;
  return p < 0 ? 0 : p > 1 ? 1 : p;
}

export function step(w: World) {
  const { cols, rows, cells, depth } = w;
  const next = new Uint8Array(cells.length);
  const nextDepth = new Uint8Array(depth);
  const longe = w.alcance > 0;
  const ref = reforco(w);
  const gen = gentileza(w);
  const pDentro = chanceContato(w, false);
  const pFora = w.bolhas ? chanceContato(w, true) : pDentro;
  let moved = false;
  let novos = 0;
  let antes = 0;
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const i = y * cols + x;
      const cur = cells[i] ?? 0;
      if (cur === 1) antes++;
      const g = grupo(x);
      let spread = 0; // vizinhos de perto repassando (peso da ponte no reforço)
      let apoio = 0; // quantos repassam à vista, perto ou longe
      let informed = 0;
      let check = 0;
      let size = 0;
      let escapa = 1; // chance de nenhum contato passar a mensagem
      let menor = 255;
      const olha = (nx: number, ny: number, perto: boolean) => {
        const j = ny * cols + nx;
        const v = cells[j] ?? 0;
        if (v === 0) return;
        informed++;
        if (v === 3) check++;
        if (v !== 1) return;
        const fora = w.bolhas === 1 && grupo(nx) !== g;
        apoio++;
        if (perto) spread += fora ? w.ponte : 1;
        const d = depth[j] ?? 0;
        if (gen && d >= GRAUS) return;
        escapa *= 1 - (fora ? pFora : pDentro);
        if (d < menor) menor = d;
      };
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          if (dx === 0 && dy === 0) continue;
          const nx = x + dx;
          const ny = y + dy;
          if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
          size++;
          olha(nx, ny, true);
        }
      }
      if (longe) {
        for (const nx of [x - 5, x + 5]) {
          if (nx < 0 || nx >= cols) continue;
          olha(nx, y, false);
        }
      }
      let out: number = cur;
      if (ref) {
        if (cur === 0) {
          const total = size + (longe ? 2 : 0);
          if (total > 0 && spread / total >= w.theta && (w.beta >= 1 || rand(w) < w.beta)) out = 1;
        } else if (cur === 3) {
          out = 2;
        }
      } else if (cur === 0) {
        const pCorr = check > 0 ? 1 - Math.pow(1 - w.beta, check) : 0;
        if (pCorr > 0 && (pCorr >= 1 || rand(w) < pCorr)) {
          out = 3;
        } else {
          const pOuve = 1 - escapa;
          if (pOuve > 0 && (pOuve >= 1 || rand(w) < pOuve)) {
            // Espiral do silêncio: sem apoio à vista, a pessoa ouve e se cala
            out = w.espiral && apoio < 2 ? 2 : 1;
            nextDepth[i] = menor === 255 ? 0 : menor + 1;
          }
        }
      } else if (cur === 1) {
        if (gen) {
          out = 2;
        } else {
          const pCala = informed > 0 ? 1 - Math.pow(1 - w.alpha, informed) : 0;
          if (pCala > 0 && (pCala >= 1 || rand(w) < pCala)) out = 2;
        }
      }
      next[i] = out;
      if (out !== cur) {
        moved = true;
        if (out === 1) novos++;
      }
    }
  }
  w.cells.set(next);
  w.depth.set(nextDepth);
  w.gen += 1;
  w.moved = moved;
  w.r = antes > 0 ? novos / antes : null;
  pushHist(w);
}

function pushHist(w: World) {
  const n = w.cells.length || 1;
  let spread = 0;
  let seen = 0;
  for (const v of w.cells) {
    if (v === 1) spread++;
    if (v === 2 || v === 3) seen++;
  }
  w.hist.push(spread / n);
  w.histSeen.push(seen / n);
  w.histR.push(w.r ?? 0);
  if (w.hist.length > HIST) {
    w.hist.shift();
    w.histSeen.shift();
    w.histR.shift();
  }
}

/** Parte da grade que recebeu a mensagem (repassa ou já viu). */
function recebeu(w: World, g?: 0 | 1) {
  let n = 0;
  let total = 0;
  for (let y = 0; y < w.rows; y++) {
    for (let x = 0; x < w.cols; x++) {
      if (g !== undefined && grupo(x) !== g) continue;
      total++;
      const v = w.cells[y * w.cols + x];
      if (v === 1 || v === 2) n++;
    }
  }
  return total ? n / total : 0;
}

export type Ensaio = { n: number; media: number; min: number; max: number };

/** Roda a cena n vezes, do começo, com sementes diferentes, e resume o alcance. */
export function ensaio(w: World, n = 30): Ensaio {
  const c: World = {
    ...w,
    cells: new Uint8Array(w.cells.length),
    depth: new Uint8Array(w.depth.length),
    hist: [],
    histSeen: [],
    histR: [],
  };
  let soma = 0;
  let min = 1;
  let max = 0;
  for (let k = 0; k < n; k++) {
    c.seed = (w.seed + Math.imul(k + 1, 0x9e3779b1)) | 0;
    recomecar(c);
    let parado = 0;
    while (c.gen < 150 && parado < 3) {
      step(c);
      let ativos = 0;
      for (const v of c.cells) if (v === 1) ativos++;
      if (ativos === 0) break;
      parado = c.moved ? 0 : parado + 1;
      if (reforco(c) && c.beta >= 1 && !c.moved) break;
    }
    const a = recebeu(c);
    soma += a;
    if (a < min) min = a;
    if (a > max) max = a;
  }
  return { n, media: soma / n, min, max };
}

export type Tone = "ok" | "warn" | "idle";

export type Hud = {
  gen: number;
  silent: number;
  spreading: number;
  seen: number;
  correction: number;
  total: number;
  r: number | null;
  pDentro: number;
  pFora: number;
  fator: number;
  recebeu: number;
  recebeuA: number;
  recebeuB: number;
  goal: string;
  status: string;
  tone: Tone;
};

const METAS: Record<Tipo, string> = {
  neutra: "Um vizinho pode bastar para repetir. O boato se cala quando encontra quem já sabe.",
  moral: "Cada palavra de indignação aumenta em 20% a chance de repasse dentro do grupo.",
  emocao: "Emoção que agita faz repassar mais. Emoção que desanima faz repassar menos.",
  aviso: "Você avisa para proteger alguém. A conta é a do boato; o que muda é a intenção.",
  gentileza: "Um gesto puxa outro, que puxa outro. A influência some depois do terceiro passo.",
  reforco: "Só passa com reforço por perto. O algoritmo dilui, não acelera.",
};

export function readHud(w: World): Hud {
  let silent = 0;
  let spreading = 0;
  let seen = 0;
  let correction = 0;
  for (const v of w.cells) {
    if (v === 0) silent++;
    else if (v === 1) spreading++;
    else if (v === 3) correction++;
    else seen++;
  }
  const ref = reforco(w);
  let status = "Espalhando";
  let tone: Tone = "idle";
  if (w.gen === 0) {
    status = "Pronto para começar";
  } else if (spreading === 0) {
    if (ref) {
      status = "Ninguém repassando";
      tone = "warn";
    } else if (gentileza(w)) {
      status = "A onda de gentileza parou";
      tone = "warn";
    } else {
      status = "A mensagem se calou";
      tone = "ok";
    }
  } else if (ref && !w.moved && w.beta >= 1) {
    status = silent === 0 ? "Todo mundo aderiu" : "Parou: falta reforço por perto";
    tone = silent === 0 ? "ok" : "warn";
  }
  return {
    gen: w.gen,
    silent,
    spreading,
    seen,
    correction,
    total: w.cells.length,
    r: w.r,
    pDentro: chanceContato(w, false),
    pFora: chanceContato(w, true),
    fator: fatorTipo(w),
    recebeu: recebeu(w),
    recebeuA: recebeu(w, 0),
    recebeuB: recebeu(w, 1),
    goal: METAS[w.tipo],
    status,
    tone,
  };
}

// ---------- desenho ----------

export const COR = {
  fundo: "#16130f",
  silencio: "#2a241c",
  silencioB: "#262433",
  repasse: "#e6a23c",
  jaViu: "#a98c6e",
  correcao: "#8fd0c4",
  alcance: "#b9e07a",
  ponte: "#f4d35e",
} as const;

function shade(hex: string, amount: number) {
  const n = [1, 3, 5].map((o) => parseInt(hex.slice(o, o + 2), 16));
  const t = amount < 0 ? 0 : 255;
  const k = Math.abs(amount);
  return `rgb(${n.map((c) => Math.round(c + (t - c) * k)).join(",")})`;
}

/** Relevo fino: silêncio afundado, repasse e correção elevados, já viu rente. */
export function drawGrid(ctx: CanvasRenderingContext2D, w: World, cell: number) {
  const width = cell * w.cols;
  const height = cell * w.rows;
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = COR.fundo;
  ctx.fillRect(0, 0, width, height);
  const gap = cell >= 10 ? 1 : 0;
  const b = cell >= 16 ? 2 : 1;
  for (let y = 0; y < w.rows; y++) {
    for (let x = 0; x < w.cols; x++) {
      const v = w.cells[y * w.cols + x] ?? 0;
      const quieto = w.bolhas && x >= DIVISA ? COR.silencioB : COR.silencio;
      const base = v === 1 ? COR.repasse : v === 3 ? COR.correcao : v === 2 ? COR.jaViu : quieto;
      const px = x * cell + gap;
      const py = y * cell + gap;
      const s = cell - gap * 2;
      ctx.fillStyle = base;
      ctx.fillRect(px, py, s, s);
      if (s < 6 || v === 2) continue;
      const raised = v === 1 || v === 3;
      const light = raised ? shade(base, 0.45) : shade(base, -0.45);
      const dark = raised ? shade(base, -0.4) : shade(base, 0.16);
      ctx.fillStyle = light;
      ctx.fillRect(px, py, s, b);
      ctx.fillRect(px, py, b, s);
      ctx.fillStyle = dark;
      ctx.fillRect(px, py + s - b, s, b);
      ctx.fillRect(px + s - b, py, b, s);
    }
  }
  if (w.bolhas) {
    ctx.fillStyle = COR.ponte;
    const lw = Math.max(1, Math.round(cell / 12));
    ctx.fillRect(DIVISA * cell - lw / 2, 0, lw, height);
  }
}

const EIXO = "#9a8c7d";
const ML = 30; // margem para os números da esquerda
const MR = 30; // margem para o valor atual, na ponta da curva
const MB = 13; // margem para o número da geração

function teto(v: number, degraus: number[]) {
  for (const d of degraus) if (v <= d) return d;
  return degraus[degraus.length - 1]!;
}

function geracoes(ctx: CanvasRenderingContext2D, w: World, xDe: (i: number) => number, y: number) {
  const inicio = w.gen - (w.hist.length - 1);
  ctx.fillStyle = EIXO;
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  for (let i = 0; i < HIST; i += 20) ctx.fillText(String(inicio + i), xDe(i), y);
}

/**
 * Um gráfico, duas faixas separadas por um corte: em cima quem já viu ou corrigiu
 * (0 a 240 pessoas), embaixo quem está repassando, com escala própria.
 * Assim a curva pequena não some e as duas mostram número de pessoas.
 */
export function drawSpark(ctx: CanvasRenderingContext2D, w: World, width: number, height: number) {
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = "#0b0907";
  ctx.fillRect(0, 0, width, height);
  const n = w.cells.length;
  const x0 = ML;
  const x1 = width - MR;
  const xDe = (i: number) => x0 + (i / (HIST - 1)) * (x1 - x0);
  const faixa = (height - MB - 6) / 2;
  ctx.font = "600 10px Inter, system-ui, sans-serif";
  const desenha = (topo: number, data: number[], color: string, max: number, meio: boolean) => {
    const base = topo + faixa;
    const yDe = (v: number) => base - (Math.min(max, v) / max) * (faixa - 5);
    ctx.fillStyle = EIXO;
    ctx.textAlign = "right";
    ctx.textBaseline = "middle";
    ctx.fillText("0", x0 - 5, base - 3);
    ctx.fillText(String(max), x0 - 5, yDe(max) + 2);
    if (meio) ctx.fillText(String(max / 2), x0 - 5, yDe(max / 2));
    ctx.strokeStyle = "#2c251e";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x0, base);
    ctx.lineTo(x1, base);
    ctx.stroke();
    if (!data.length) return;
    ctx.beginPath();
    data.forEach((f, i) => {
      const y = yDe(f * n);
      if (i === 0) ctx.moveTo(xDe(i), y);
      else ctx.lineTo(xDe(i), y);
    });
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.stroke();
    const ult = Math.round(data[data.length - 1]! * n);
    ctx.fillStyle = color;
    ctx.textAlign = "left";
    ctx.font = "700 11px Inter, system-ui, sans-serif";
    ctx.fillText(String(ult), xDe(data.length - 1) + 4, Math.max(topo + 6, Math.min(base - 5, yDe(ult))));
    ctx.font = "600 10px Inter, system-ui, sans-serif";
  };
  desenha(2, w.histSeen, COR.jaViu, n, true);
  const pico = Math.max(0, ...w.hist) * n;
  desenha(4 + faixa, w.hist, COR.repasse, teto(pico, [10, 20, 40, 80, 120, 240]), false);
  // o corte entre as duas faixas
  ctx.setLineDash([2, 3]);
  ctx.strokeStyle = "#5a4e42";
  ctx.beginPath();
  ctx.moveTo(4, 3 + faixa);
  ctx.lineTo(width - 4, 3 + faixa);
  ctx.stroke();
  ctx.setLineDash([]);
  geracoes(ctx, w, xDe, height - 3);
}

/** Número de alcance passo a passo, com a linha tracejada no 1. */
export function drawR(ctx: CanvasRenderingContext2D, w: World, width: number, height: number) {
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = "#0b0907";
  ctx.fillRect(0, 0, width, height);
  // o eixo cresce para a curva nunca sair do gráfico
  const topo = Math.max(2, Math.ceil(Math.max(0, ...w.histR)));
  const x0 = 18;
  const x1 = width - 6;
  const xDe = (i: number) => x0 + (i / (HIST - 1)) * (x1 - x0);
  const yDe = (v: number) => height - 5 - (Math.min(topo, v) / topo) * (height - 12);
  ctx.font = "600 10px Inter, system-ui, sans-serif";
  ctx.textAlign = "right";
  ctx.textBaseline = "middle";
  ctx.fillStyle = EIXO;
  ctx.fillText("0", x0 - 5, yDe(0) - 1);
  ctx.fillText(String(topo), x0 - 5, yDe(topo) + 2);
  ctx.fillStyle = COR.alcance;
  ctx.fillText("1", x0 - 5, yDe(1));
  ctx.setLineDash([4, 4]);
  ctx.strokeStyle = "#8a7d70";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x0, yDe(1));
  ctx.lineTo(x1, yDe(1));
  ctx.stroke();
  ctx.setLineDash([]);
  if (w.histR.length < 2) return;
  ctx.beginPath();
  w.histR.forEach((v, i) => {
    if (i === 0) ctx.moveTo(xDe(i), yDe(v));
    else ctx.lineTo(xDe(i), yDe(v));
  });
  ctx.strokeStyle = COR.alcance;
  ctx.lineWidth = 2;
  ctx.stroke();
}
