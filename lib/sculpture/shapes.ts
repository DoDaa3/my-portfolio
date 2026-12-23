/**
 * The 3D shapes that the code in the hero turns into, described as lists of small tiles.
 *
 * Everything is made of three building blocks: a bar with a rectangular section that
 * follows a path, a tube around a circle, and a ball. Each tile carries one character,
 * and the characters read as real code along the surface.
 */
import { CHARSET } from '@/lib/glyphs';

type ModelId = 'brackets' | 'react' | 'next' | 'typescript';
/** `page` is the code itself, lying flat in the editor window */
export type ShapeId = 'page' | ModelId;
const MODEL_IDS: ModelId[] = ['brackets', 'react', 'next', 'typescript'];
export const SHAPES: ShapeId[] = ['page', ...MODEL_IDS];

/** Characters on the tiles: the same set as the background, plus quotes and an empty tile */
export const TILE_CHARS = `${CHARSET}"' `;
/** Width of a tile compared to its height, like a monospace character */
export const TILE_ASPECT = 0.64;

/** Numbers stored per tile: x y z height, quaternion, tone flow character width */
export const TILE_FLOATS = 12;

// Tile colors. The shader holds the matching palette
const NAVY = 0;
const COBALT = 1;
const ICE = 2;
const AMBER = 3;
/** Cobalt with quiet characters, so what stands on it stays readable */
const PLATE = 4;
/** Tones from here on are the text colors of the page: only the character shows, no tile */
export const FIRST_TEXT_TONE = 5;
export const TEXT_TONES = 8;

/** Marks tiles that never settle: they keep rising from the window to the shape */
const DUST = -2;
const DUST_COUNT = 130;

type Vec = [number, number, number];

const cross = (a: Vec, b: Vec): Vec => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const mul = (a: Vec, k: number): Vec => [a[0] * k, a[1] * k, a[2] * k];
const add = (...all: Vec[]): Vec => all.reduce((s, v) => [s[0] + v[0], s[1] + v[1], s[2] + v[2]], [0, 0, 0]);

/** The rotation that turns a flat tile so it faces `n` with its text running along `r` */
function facing(r: Vec, n: Vec): [number, number, number, number] {
  const u = cross(n, r);
  const [m00, m10, m20] = r;
  const [m01, m11, m21] = u;
  const [m02, m12, m22] = n;
  const trace = m00 + m11 + m22;
  if (trace > 0) {
    const s = Math.sqrt(trace + 1) * 2;
    return [(m21 - m12) / s, (m02 - m20) / s, (m10 - m01) / s, s / 4];
  }
  if (m00 > m11 && m00 > m22) {
    const s = Math.sqrt(1 + m00 - m11 - m22) * 2;
    return [s / 4, (m01 + m10) / s, (m02 + m20) / s, (m21 - m12) / s];
  }
  if (m11 > m22) {
    const s = Math.sqrt(1 + m11 - m00 - m22) * 2;
    return [(m01 + m10) / s, s / 4, (m12 + m21) / s, (m02 - m20) / s];
  }
  const s = Math.sqrt(1 + m22 - m00 - m11) * 2;
  return [(m02 + m20) / s, (m12 + m21) / s, s / 4, (m10 - m01) / s];
}

/** A path in the front plane: position and direction at t (0 to 1) */
type Path = (t: number) => { x: number; y: number; tx: number; ty: number };

const line = (x0: number, y0: number, x1: number, y1: number): Path => {
  const length = Math.hypot(x1 - x0, y1 - y0);
  return (t) => ({ x: x0 + (x1 - x0) * t, y: y0 + (y1 - y0) * t, tx: (x1 - x0) / length, ty: (y1 - y0) / length });
};

/** Clockwise from the top, so text on the outside reads left to right */
const circle = (radius: number): Path => (t) => {
  const a = Math.PI / 2 - t * Math.PI * 2;
  return { x: Math.cos(a) * radius, y: Math.sin(a) * radius, tx: Math.sin(a), ty: -Math.cos(a) };
};

/** The curve of an S: the top arc turns one way, the bottom arc the other */
const letterS = (cx: number, cy: number, rx: number, ry: number): Path => (t) => {
  const deg = Math.PI / 180;
  const top = t < 0.5;
  const a = top ? (25 + (t / 0.5) * 245) * deg : (90 - ((t - 0.5) / 0.5) * 245) * deg;
  const turn = top ? 1 : -1;
  const dx = -Math.sin(a) * rx * turn;
  const dy = Math.cos(a) * ry * turn;
  const length = Math.hypot(dx, dy);
  return { x: cx + Math.cos(a) * rx, y: cy + (top ? ry : -ry) + Math.sin(a) * ry, tx: dx / length, ty: dy / length };
};

interface BarOptions {
  width: number;
  depth: number;
  tone: number;
  /** Center of the bar, front to back */
  z?: number;
  back?: boolean;
  start?: boolean;
  end?: boolean;
  /** Where a tile sits in the light that runs over the shape. Below 0 = never lit */
  flow?: (x: number, y: number, t: number) => number;
  skip?: (x: number, y: number) => boolean;
}

function modeler(tile: number, source: string) {
  const tileW = tile * TILE_ASPECT;
  const out: number[][] = [];
  let typed = 0;
  const put = (p: Vec, r: Vec, n: Vec, tone: number, flow: number, sx: number, sy: number) => {
    const char = TILE_CHARS.indexOf(source[typed++ % source.length]);
    out.push([...p, sy, ...facing(r, n), tone, flow, char < 0 ? TILE_CHARS.length - 1 : char, sx]);
  };

  /** Evenly spaced points along a path shifted sideways by `offset` */
  const row = (path: Path, offset: number, size: number) => {
    const steps = 160;
    const points = Array.from({ length: steps + 1 }, (_, i) => {
      const p = path(i / steps);
      return { ...p, x: p.x - p.ty * offset, y: p.y + p.tx * offset };
    });
    const lengths = [0];
    for (let i = 1; i <= steps; i++) lengths.push(lengths[i - 1] + Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y));
    const total = lengths[steps];
    const count = Math.max(1, Math.round(total / size));
    let i = 1;
    return Array.from({ length: count }, (_, k) => {
      const at = ((k + 0.5) / count) * total;
      while (i < steps && lengths[i] < at) i++;
      const f = (at - lengths[i - 1]) / (lengths[i] - lengths[i - 1] || 1);
      const a = points[i - 1];
      const b = points[i];
      const p = path((i - 1 + f) / steps);
      return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f, tx: p.tx, ty: p.ty, t: (i - 1 + f) / steps, stretch: total / count / size };
    });
  };

  const bar = (path: Path, { width, depth, tone, z = 0, back = true, start = true, end = true, flow = () => -1, skip }: BarOptions) => {
    const across = Math.max(1, Math.round(width / tile));
    const layers = Math.max(1, Math.round(depth / tile));
    const face = (side: 1 | -1) => {
      for (let k = 0; k < across; k++) {
        const offset = width * (0.5 - (k + 0.5) / across);
        for (const p of row(path, offset, tileW)) {
          if (skip?.(p.x, p.y)) continue;
          put([p.x, p.y, z + (side * depth) / 2], [p.tx * side, p.ty * side, 0], [0, 0, side], tone, flow(p.x, p.y, p.t), p.stretch, width / across / tile);
        }
      }
    };
    face(1);
    if (back) face(-1);
    for (const side of [1, -1]) {
      const edge = row(path, (side * width) / 2, tileW);
      for (let k = 0; k < layers; k++) {
        const pz = z + depth * (0.5 - (k + 0.5) / layers);
        for (const p of edge) {
          if (skip?.(p.x, p.y)) continue;
          put([p.x, p.y, pz], [p.tx, p.ty, 0], [-p.ty * side, p.tx * side, 0], tone, flow(p.x, p.y, p.t), p.stretch, depth / layers / tile);
        }
      }
    }
    const columns = Math.max(1, Math.round(depth / tileW));
    const cap = (t: 0 | 1) => {
      const p = path(t);
      const n: Vec = t ? [p.tx, p.ty, 0] : [-p.tx, -p.ty, 0];
      const up: Vec = [-p.ty, p.tx, 0];
      const right = cross(up, n);
      for (let k = 0; k < across; k++) {
        const offset = width * (0.5 - (k + 0.5) / across);
        for (let c = 0; c < columns; c++) {
          const along = depth * ((c + 0.5) / columns - 0.5);
          const x = p.x + up[0] * offset;
          const y = p.y + up[1] * offset;
          if (skip?.(x, y)) continue;
          put([x, y, z + right[2] * along], right, n, tone, flow(x, y, t), depth / columns / tileW, width / across / tile);
        }
      }
    };
    if (start) cap(0);
    if (end) cap(1);
  };

  /** A ring with a round section. `x` and `y` are the two directions it lies in */
  const tube = (radius: number, thickness: number, x: Vec, y: Vec, tone: number, phase: number) => {
    const axis = cross(x, y);
    const around = Math.max(5, Math.round((Math.PI * 2 * thickness) / tile));
    for (let k = 0; k < around; k++) {
      const s = (k / around) * Math.PI * 2;
      const r = radius + Math.cos(s) * thickness;
      const count = Math.round((Math.PI * 2 * r) / tileW);
      for (let c = 0; c < count; c++) {
        const a = -(c / count) * Math.PI * 2;
        const outward = add(mul(x, Math.cos(a)), mul(y, Math.sin(a)));
        const n = add(mul(outward, Math.cos(s)), mul(axis, Math.sin(s)));
        const along = add(mul(x, Math.sin(a)), mul(y, -Math.cos(a)));
        put(add(mul(outward, r), mul(axis, Math.sin(s) * thickness)), along, n, tone, (c / count + phase) % 1, (Math.PI * 2 * r) / count / tileW, (Math.PI * 2 * thickness) / around / tile);
      }
    }
  };

  const ball = (radius: number, tone: number) => {
    const rows = Math.round((Math.PI * radius) / tile);
    for (let k = 0; k < rows; k++) {
      const lat = ((k + 0.5) / rows) * Math.PI;
      const r = Math.sin(lat) * radius;
      const count = Math.max(3, Math.round((Math.PI * 2 * r) / tileW));
      for (let c = 0; c < count; c++) {
        const a = (c / count) * Math.PI * 2;
        const n: Vec = [Math.sin(a) * Math.sin(lat), Math.cos(lat), Math.cos(a) * Math.sin(lat)];
        put(mul(n, radius), [Math.cos(a), 0, -Math.sin(a)], n, tone, -1, (Math.PI * 2 * r) / count / tileW, (Math.PI * radius) / rows / tile);
      }
    }
  };

  return { bar, tube, ball, out };
}

type Modeler = ReturnType<typeof modeler>;

const D = Math.SQRT1_2;

const MODELS: Record<ModelId, { source: string; build: (m: Modeler) => void }> = {
  brackets: {
    source: 'export default function Portfolio() { return <Hero name="Omar Amine" role="Frontend Engineer" />; } ',
    build: ({ bar }) => {
      const width = 0.26;
      const depth = 0.52;
      const arm = 0.88;
      const half = width / 2;
      const flow = (x: number) => (x + 1.4) / 2.8;
      // Two arms at a right angle: one runs through the corner, the other starts at its side
      const chevron = (x: number, dir: 1 | -1) => {
        const [ex, ey] = [x + dir * arm * D, arm * D];
        const [ox, oy] = [dir * half * D, half * D];
        const options = { width, depth, tone: COBALT, flow };
        if (dir === 1) {
          bar(line(x - ox, -oy, ex, ey), options);
          bar(line(x + ox, -oy, ex, -ey), { ...options, start: false });
        } else {
          bar(line(ex, ey, x - ox, -oy), options);
          bar(line(ex, -ey, x + ox, -oy), { ...options, end: false });
        }
      };
      chevron(-1.22, 1);
      chevron(1.22, -1);
      bar(line(-0.25, -0.88, 0.25, 0.88), { width, depth, tone: AMBER });
    },
  },

  react: {
    source: 'const [open, setOpen] = useState(false); useEffect(() => { document.title = "Omar Amine"; }, []); ',
    build: ({ tube, ball }) => {
      ball(0.24, AMBER);
      // Three round orbits. Seen from the front they are the ellipses of the React logo
      const tilt = (68 * Math.PI) / 180;
      for (let k = 0; k < 3; k++) {
        const a = (k * Math.PI) / 3;
        const x: Vec = [Math.cos(a), Math.sin(a), 0];
        const y: Vec = [-Math.sin(a) * Math.cos(tilt), Math.cos(a) * Math.cos(tilt), Math.sin(tilt)];
        tube(1.06, 0.07, x, y, COBALT, k / 3);
      }
    },
  },

  next: {
    source: 'export const revalidate = 3600; export default async function Page() { const projects = await getProjects(); ',
    build: ({ bar }) => {
      const radius = 1.02;
      const front = 0.12;
      const width = 0.19;
      const depth = 0.16;
      bar(circle(radius / 2), { width: radius, depth: front * 2, tone: NAVY, start: false, end: false, flow: (x, y, t) => (Math.hypot(x, y) > radius * 0.86 ? t : -1) });
      const letter = { width, depth, tone: ICE, z: front + depth / 2, back: false };
      const left = -0.38;
      const top = 0.5;
      bar(line(left, -top, left, top), letter);
      bar(line(left, top - width * 0.3, 0.53, -0.7), { ...letter, start: false, skip: (x, y) => x < left + width / 2 && y > -top });
      bar(line(0.38, -0.12, 0.38, top), letter);
    },
  },

  typescript: {
    source: 'type Project = { title: string; stack: string[]; live: boolean }; const omar: Engineer = { remote: true }; ',
    build: ({ bar }) => {
      const half = 0.94;
      const front = 0.16;
      bar(line(-half, 0, half, 0), { width: half * 2, depth: front * 2, tone: PLATE, flow: (x, y) => (x - y + half * 2) / (half * 4) });
      const width = 0.16;
      const depth = 0.16;
      const letter = { width, depth, tone: ICE, z: front + depth / 2, back: false };
      const top = 0.08;
      const height = 0.8;
      bar(line(-0.62, top - width / 2, 0, top - width / 2), letter);
      bar(line(-0.31, top - height, -0.31, top - width), { ...letter, end: false });
      bar(letterS(0.44, top - height / 2, 0.24, (height - width) / 4), letter);
    },
  },
};

export interface ShapeSet {
  count: number;
  tiles: Record<ModelId, Float32Array>;
  /** Four random numbers per tile */
  seeds: Float32Array;
}

/** Tiles travel to a similar place in the next shape, with some disorder */
const travelOrder = (x: number, y: number) => x * 0.8 + y * 0.5 + Math.random() * 0.7;

/** Stretches a list of tiles to `count`. Spare tiles wait inside another one with no size */
function spread(tiles: number[][], count: number, data: Float32Array) {
  let last = -1;
  for (let i = 0; i < count; i++) {
    const from = Math.floor((i * tiles.length) / count);
    data.set(tiles[from], i * TILE_FLOATS);
    if (from === last) data[i * TILE_FLOATS + 3] = data[i * TILE_FLOATS + 11] = 0;
    last = from;
  }
  return data;
}

/** Builds every shape with the same number of tiles, so any of them can turn into any other */
export function buildShapes(tile: number): ShapeSet {
  const models = MODEL_IDS.map((id) => {
    const m = modeler(tile, MODELS[id].source);
    MODELS[id].build(m);
    return m.out
      .map((t) => ({ t, key: travelOrder(t[0], t[1]) }))
      .sort((a, b) => a.key - b.key)
      .map(({ t }) => t);
  });
  const solid = Math.max(...models.map((m) => m.length));
  const count = solid + DUST_COUNT;
  const dust = Array.from({ length: DUST_COUNT }, () => {
    const a = Math.random() * Math.PI * 2;
    const r = Math.sqrt(Math.random());
    const tone = [COBALT, COBALT, ICE, AMBER][Math.floor(Math.random() * 4)];
    return [Math.cos(a) * r * 1.15, 0, Math.sin(a) * r * 0.5, 0.75, 0, 0, 0, 1, tone, DUST, Math.floor(Math.random() * CHARSET.length), 0.75];
  });
  const tiles = {} as Record<ModelId, Float32Array>;
  models.forEach((model, k) => {
    const data = spread(model, solid, new Float32Array(count * TILE_FLOATS));
    dust.forEach((d, i) => data.set(d, (solid + i) * TILE_FLOATS));
    tiles[MODEL_IDS[k]] = data;
  });
  const seeds = Float32Array.from({ length: count * 4 }, (_, i) => (i % 4 === 3 ? Math.random() : Math.random() * 2 - 1));
  return { count, tiles, seeds };
}

/** One character of the page: its middle in shape units, its height in tiles, its text color */
export interface Letter {
  x: number;
  y: number;
  height: number;
  char: string;
  tone: number;
}

/** The code in the window as tiles. Each letter hides a stack of spare tiles that pour out of it */
export function buildPage(letters: Letter[], count: number) {
  const tiles = letters
    .map((l) => ({ l, key: travelOrder(l.x, l.y) }))
    .sort((a, b) => a.key - b.key)
    .map(({ l }) => [l.x, l.y, 0, l.height, 0, 0, 0, 1, FIRST_TEXT_TONE + l.tone, -1, Math.max(0, TILE_CHARS.indexOf(l.char)), l.height]);
  return spread(tiles, count, new Float32Array(count * TILE_FLOATS));
}
