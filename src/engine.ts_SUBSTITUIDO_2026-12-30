// Motor do Repasse ético. As regras são as mesmas da primeira versão publicada;
// aqui só mudam os nomes, que ficaram legíveis, e o desenho da grade.

export type Cargo = "boato" | "cortesia";
export type Scene = "postagem" | "feed" | "resposta";

/** 0 silêncio · 1 repasse · 2 já viu · 3 correção */
export type Cell = 0 | 1 | 2 | 3;

export const COLS = 15;
export const ROWS = 16;
const HIST = 80;

export type World = {
  cols: number;
  rows: number;
  cells: Uint8Array;
  cargo: Cargo;
  scene: Scene;
  lambda: number;
  alpha: number;
  theta: number;
  alcance: 0 | 1;
  gen: number;
  hist: number[];
  histSeen: number[];
  /** a última geração mudou alguma casa? */
  moved: boolean;
};

export function createWorld(): World {
  const w: World = {
    cols: COLS,
    rows: ROWS,
    cells: new Uint8Array(COLS * ROWS),
    cargo: "boato",
    scene: "postagem",
    lambda: 1,
    alpha: 1,
    theta: 0.25,
    alcance: 0,
    gen: 0,
    hist: [],
    histSeen: [],
    moved: true,
  };
  setScene(w, "postagem");
  return w;
}

function reset(w: World) {
  w.cells.fill(0);
  w.gen = 0;
  w.hist = [];
  w.histSeen = [];
  w.moved = true;
}

export function setScene(w: World, scene: Scene) {
  w.scene = scene;
  reset(w);
  const cx = (w.cols / 2) | 0;
  const cy = (w.rows / 2) | 0;
  w.cargo = "boato";
  w.lambda = 1;
  w.alpha = 1;
  if (scene === "postagem") {
    w.alcance = 0;
    w.cells[cy * w.cols + cx] = 1;
  } else if (scene === "feed") {
    w.alcance = 1;
    w.cells[cy * w.cols + 2] = 1;
  } else {
    w.alcance = 0;
    w.cells[cy * w.cols + 1] = 1;
    for (let i = 0; i < 5; i++) step(w);
    for (let y = cy - 3; y <= cy + 3; y++) {
      if (y >= 0 && y < w.rows) w.cells[y * w.cols + 9] = 3;
    }
  }
  pushHist(w);
}

export function setCargo(w: World, cargo: Cargo) {
  w.cargo = cargo;
  reset(w);
  const cx = (w.cols / 2) | 0;
  const cy = (w.rows / 2) | 0;
  w.scene = "postagem";
  if (cargo === "boato") {
    w.lambda = 1;
    w.alpha = 1;
    w.alcance = 0;
    w.cells[cy * w.cols + cx] = 1;
  } else {
    w.theta = 0.25;
    w.alcance = 0;
    for (let y = cy; y <= cy + 1; y++) for (let x = cx; x <= cx + 1; x++) w.cells[y * w.cols + x] = 1;
  }
  pushHist(w);
}

export function stamp(w: World, x: number, y: number, v: Cell) {
  if (x < 0 || y < 0 || x >= w.cols || y >= w.rows) return;
  w.cells[y * w.cols + x] = v;
  w.moved = true;
}

export function step(w: World) {
  const { cols, rows, cells } = w;
  const next = new Uint8Array(cells.length);
  const longe = w.alcance > 0;
  let moved = false;
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const i = y * cols + x;
      const cur = cells[i] ?? 0;
      let spread = 0;
      let informed = 0;
      let check = 0;
      let size = 0;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          if (dx === 0 && dy === 0) continue;
          const nx = x + dx;
          const ny = y + dy;
          if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
          size++;
          const v = cells[ny * cols + nx] ?? 0;
          if (v === 1) spread++;
          if (v === 1 || v === 2 || v === 3) informed++;
          if (v === 3) check++;
        }
      }
      let farSpread = 0;
      let farInformed = 0;
      let farCheck = 0;
      if (longe) {
        for (const nx of [x - 5, x + 5]) {
          if (nx < 0 || nx >= cols) continue;
          const v = cells[y * cols + nx] ?? 0;
          if (v === 1) farSpread++;
          if (v === 1 || v === 2 || v === 3) farInformed++;
          if (v === 3) farCheck++;
        }
      }
      let out: number;
      if (w.cargo === "cortesia") {
        if (cur === 0) {
          const total = size + (longe ? 2 : 0);
          out = total > 0 && spread / total >= w.theta ? 1 : 0;
        } else {
          out = cur === 1 ? 1 : cur === 3 ? 2 : cur;
        }
      } else if (cur === 0) {
        const corrected = check + farCheck >= 1;
        const told = (spread + farSpread) * w.lambda >= 1;
        out = corrected ? 3 : told ? 1 : 0;
      } else {
        out = cur === 1 ? ((informed + farInformed) * w.alpha >= 1 ? 2 : 1) : cur;
      }
      next[i] = out;
      if (out !== cur) moved = true;
    }
  }
  w.cells.set(next);
  w.gen += 1;
  w.moved = moved;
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
  if (w.hist.length > HIST) {
    w.hist.shift();
    w.histSeen.shift();
  }
}

export type Tone = "ok" | "warn" | "idle";

export type Hud = {
  gen: number;
  silent: number;
  spreading: number;
  seen: number;
  correction: number;
  total: number;
  rise: number;
  fall: number;
  goal: string;
  status: string;
  tone: Tone;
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
  const total = w.cells.length;
  const rise = total ? (w.lambda * silent * spreading) / total : 0;
  const informed = spreading + seen + correction;
  const fall = total ? (w.alpha * spreading * informed) / total : 0;
  const boato = w.cargo === "boato";

  let status = "Espalhando";
  let tone: Tone = "idle";
  if (w.gen === 0) {
    status = "Pronto para começar";
  } else if (spreading === 0) {
    status = boato ? "O boato se calou" : "Ninguém repassando";
    tone = boato ? "ok" : "warn";
  } else if (!w.moved) {
    status = boato ? "Parou de avançar" : silent === 0 ? "Todo mundo aderiu" : "Parou: falta reforço por perto";
    tone = !boato && silent === 0 ? "ok" : "warn";
  }

  return {
    gen: w.gen,
    silent,
    spreading,
    seen,
    correction,
    total,
    rise,
    fall,
    goal: boato
      ? "Um vizinho basta para repetir. O boato se cala quando encontra quem já viu."
      : "Cortesia só passa com reforço perto. O algoritmo dilui, não acelera.",
    status,
    tone,
  };
}

// ---------- desenho ----------

export const COR = {
  fundo: "#16130f",
  silencio: "#2a241c",
  repasse: "#e6a23c",
  jaViu: "#a98c6e",
  correcao: "#8fd0c4",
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
      const base = v === 1 ? COR.repasse : v === 3 ? COR.correcao : v === 2 ? COR.jaViu : COR.silencio;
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
}

export function drawSpark(ctx: CanvasRenderingContext2D, w: World, width: number, height: number) {
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = "#0b0907";
  ctx.fillRect(0, 0, width, height);
  const line = (data: number[], color: string) => {
    if (data.length < 2) return;
    ctx.beginPath();
    data.forEach((v, i) => {
      const x = (i / (HIST - 1)) * (width - 8) + 4;
      const y = height - 4 - Math.max(0, Math.min(1, v)) * (height - 8);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.stroke();
  };
  line(w.histSeen, COR.jaViu);
  line(w.hist, COR.repasse);
}
