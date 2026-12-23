/**
 * Turns pictures into code characters and back.
 *
 * Characters are picked by shape, not only by brightness: every glyph and every
 * picture cell is measured in six zones (2 across, 3 down) and the closest glyph
 * wins, which keeps edges like a jawline or a line of UI text readable.
 */

export const CHARSET = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789{}[]()<>/\\=+-*;:.,_$#@&|!?%~^';
export const randomChar = () => CHARSET[(Math.random() * CHARSET.length) | 0];

const ZX = 2;
const ZY = 3;
const ZONES = ZX * ZY;

export interface Cell {
  w: number;
  h: number;
  font: number;
}

/** `seed` picks between glyphs that fit about equally well, so flat areas don't repeat one letter */
type Matcher = (zones: ArrayLike<number>, seed: number) => string;

const matchers = new Map<string, Matcher>();

/** Measures how much ink each character puts in each zone, once per font and size */
export function glyphMatcher(family: string, cell: Cell): Matcher {
  const id = `${family}/${cell.w}/${cell.h}/${cell.font}`;
  const known = matchers.get(id);
  if (known) return known;

  const scale = 5;
  const w = cell.w * scale;
  const h = cell.h * scale;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  ctx.font = `${cell.font * scale}px ${family}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const chars = [' ', ...CHARSET];
  const ink = new Float32Array(chars.length * ZONES);
  const max = new Float32Array(ZONES);
  chars.forEach((char, c) => {
    ctx.clearRect(0, 0, w, h);
    ctx.fillText(char, w / 2, h / 2);
    const { data } = ctx.getImageData(0, 0, w, h);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const zone = Math.floor((y / h) * ZY) * ZX + Math.floor((x / w) * ZX);
        ink[c * ZONES + zone] += data[(y * w + x) * 4 + 3];
      }
    }
    for (let z = 0; z < ZONES; z++) max[z] = Math.max(max[z], ink[c * ZONES + z]);
  });
  for (let i = 0; i < ink.length; i++) ink[i] /= max[i % ZONES] || 1;

  const cache = new Map<number, string>();
  const distances = new Float32Array(chars.length);
  const match: Matcher = (zones, seed) => {
    let key = 0;
    for (let z = 0; z < ZONES; z++) key = key * 16 + Math.round(Math.min(1, Math.max(0, zones[z])) * 15);
    let fits = cache.get(key);
    if (!fits) {
      // Runs thousands of times per picture, so no sorting of the whole character set
      let best = Infinity;
      for (let c = 0; c < chars.length; c++) {
        let sum = 0;
        for (let z = 0; z < ZONES; z++) sum += (ink[c * ZONES + z] - zones[z]) ** 2;
        distances[c] = Math.sqrt(sum);
        if (distances[c] < best) best = distances[c];
      }
      const close: number[] = [];
      for (let c = 0; c < chars.length; c++) if (distances[c] === best || distances[c] < best + 0.12) close.push(c);
      close.sort((x, y) => distances[x] - distances[y]);
      fits = close
        .slice(0, 6)
        .map((c) => chars[c])
        .join('');
      cache.set(key, fits);
    }
    return fits[seed % fits.length];
  };
  matchers.set(id, match);
  return match;
}

/**
 * Draws an image the way `object-fit: cover` would in a box, for a given object-position.
 * It only uses a destination box: with responsive images, source boxes are measured in
 * density-corrected pixels and end up cropping the wrong part.
 */
export function drawCover(ctx: CanvasRenderingContext2D, img: HTMLImageElement, w: number, h: number, position = '50% 50%', zoom = 1, sx = 1, sy = 1) {
  const [px, py] = parsePosition(position);
  const scale = Math.max(w / img.naturalWidth, h / img.naturalHeight) * zoom;
  const dw = img.naturalWidth * scale;
  const dh = img.naturalHeight * scale;
  ctx.drawImage(img, (w - dw) * px * sx, (h - dh) * py * sy, dw * sx, dh * sy);
}

function parsePosition(position: string): [number, number] {
  const words: Record<string, number> = { left: 0, top: 0, center: 0.5, right: 1, bottom: 1 };
  const parts = position.trim().split(/\s+/);
  if (parts.length === 1) {
    const only = parts[0];
    if (only === 'top' || only === 'bottom') return [0.5, words[only]];
    return [words[only] ?? parseFloat(only) / 100, 0.5];
  }
  const read = (part: string) => words[part] ?? parseFloat(part) / 100;
  return [read(parts[0]), read(parts[1])];
}

export interface Sample {
  chars: string[];
  colors: string[];
  /** Portraits: the cells behind the person. They stay code when the picture is shown */
  backdrop?: Uint8Array;
}

const seedOf = (i: number) => (Math.imul(i, 2654435761) >>> 7) & 1023;

interface SampleOptions {
  cell: Cell;
  family: string;
  cols: number;
  rows: number;
  position?: string;
  zoom?: number;
  look: 'portrait' | 'screen';
  dark: boolean;
  /** Text typed into the empty area behind a portrait */
  filler?: string;
}

const SCREEN_RAMP = ['#2f55b8', '#4d7dff', '#86aeff', '#c3d7ff', '#eef4ff'];
const FACE_DARK = ['#2348b4', '#2f62ea', '#5488ff', '#8fb3ff', '#c6d9ff', '#f2f6ff'];
const FACE_LIGHT = ['#0a1740', '#122a72', '#1b46c4', '#2f68f5', '#6d9aff', '#9dbdff'];

/** Reads an image into one character and one color per cell. Throws if the image can't be read */
export function sampleImage(img: HTMLImageElement, o: SampleOptions): Sample {
  const { cols, rows, cell } = o;
  const w = cols * ZX;
  const h = rows * ZY;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  ctx.imageSmoothingQuality = 'high';
  drawCover(ctx, img, cols * cell.w, rows * cell.h, o.position, o.zoom, ZX / cell.w, ZY / cell.h);
  const { data } = ctx.getImageData(0, 0, w, h);

  const total = cols * rows;
  const lum = new Float32Array(total * ZONES);
  const avg = new Float32Array(total);
  const sat = new Float32Array(total);
  const warm = new Float32Array(total);
  for (let i = 0; i < total; i++) {
    const cx = (i % cols) * ZX;
    const cy = Math.floor(i / cols) * ZY;
    let r = 0;
    let g = 0;
    let b = 0;
    for (let z = 0; z < ZONES; z++) {
      const p = ((cy + Math.floor(z / ZX)) * w + cx + (z % ZX)) * 4;
      r += data[p];
      g += data[p + 1];
      b += data[p + 2];
      const l = (0.2126 * data[p] + 0.7152 * data[p + 1] + 0.0722 * data[p + 2]) / 255;
      lum[i * ZONES + z] = l;
      avg[i] += l / ZONES;
    }
    const hi = Math.max(r, g, b);
    sat[i] = hi ? (hi - Math.min(r, g, b)) / hi : 0;
    warm[i] = (r - b) / (ZONES * 255);
  }

  const match = glyphMatcher(o.family, cell);
  const chars = new Array<string>(total);
  const colors = new Array<string>(total);
  const zones = new Float32Array(ZONES);
  const pick = (ramp: string[], t: number) => ramp[Math.min(ramp.length - 1, Math.max(0, Math.floor(t * ramp.length)))];

  if (o.look === 'screen') {
    // Interface screenshots: the page background goes dark, whatever stands out becomes ink
    const sorted = Float32Array.from(avg).sort();
    const paper = sorted[total >> 1];
    // Dark interfaces have little contrast, so scale by the strongest difference on this screen
    const spread = Float32Array.from(lum, (l) => Math.abs(l - paper)).sort();
    const gain = 1 / Math.max(0.12, spread[Math.floor(spread.length * 0.985)]);
    for (let i = 0; i < total; i++) {
      let strength = 0;
      for (let z = 0; z < ZONES; z++) {
        const v = Math.min(1, Math.abs(lum[i * ZONES + z] - paper) * gain) ** 0.7;
        zones[z] = v;
        strength += v / ZONES;
      }
      chars[i] = match(zones, seedOf(i));
      if (chars[i] === ' ' && (i * 7919) % 5 === 0) chars[i] = '.';
      colors[i] = sat[i] > 0.35 && warm[i] > 0.12 ? '#ffb82e' : pick(SCREEN_RAMP, 0.12 + strength * 1.2);
    }
    return { chars, colors };
  }

  // Portraits: find the plain, slightly warm wall behind the person by walking in from the edges
  const isWall = (i: number) => sat[i] < 0.2 && avg[i] > 0.5 && warm[i] > -0.008;
  const wall = new Uint8Array(total);
  const queue: number[] = [];
  const visit = (i: number) => {
    if (!wall[i] && isWall(i)) {
      wall[i] = 1;
      queue.push(i);
    }
  };
  for (let c = 0; c < cols; c++) visit(c);
  for (let r = 0; r < rows; r++) {
    visit(r * cols);
    visit(r * cols + cols - 1);
  }
  while (queue.length) {
    const i = queue.pop()!;
    const c = i % cols;
    if (c > 0) visit(i - 1);
    if (c < cols - 1) visit(i + 1);
    if (i >= cols) visit(i - cols);
    if (i < total - cols) visit(i + cols);
  }

  // Stretch the tones of the person to the full range, then exaggerate what differs from
  // its surroundings: eyes, brows and the jaw are small differences in brightness
  const tones = Float32Array.from(avg.filter((_, i) => !wall[i])).sort();
  const low = tones[Math.floor(tones.length * 0.03)] ?? 0;
  const high = tones[Math.floor(tones.length * 0.97)] ?? 1;
  // On a light page dark tones become heavy ink, so lift the mid-tones there
  const gamma = o.dark ? 1.35 : 0.72;
  const local = o.dark ? 0.9 : 1.1;
  const stretch = (l: number) => Math.min(1, Math.max(0, (l - low) / (high - low || 1))) ** gamma;
  const reach = 6;
  const around = (i: number) => {
    const c = i % cols;
    const r = Math.floor(i / cols);
    let sum = 0;
    let n = 0;
    for (let y = Math.max(0, r - reach); y <= Math.min(rows - 1, r + reach); y++) {
      for (let x = Math.max(0, c - reach); x <= Math.min(cols - 1, c + reach); x++) {
        const j = y * cols + x;
        if (wall[j]) continue;
        sum += avg[j];
        n++;
      }
    }
    return n ? sum / n : avg[i];
  };

  const filler = o.filler || CHARSET;
  let typed = 0;
  for (let i = 0; i < total; i++) {
    if (wall[i]) {
      chars[i] = filler[typed++ % filler.length];
      colors[i] = o.dark ? 'rgba(140,175,255,0.2)' : 'rgba(26,69,201,0.24)';
      continue;
    }
    const tie = warm[i] < -0.05 && avg[i] < 0.3;
    const near = stretch(around(i));
    const tone = (l: number) => {
      const t = stretch(l);
      return Math.min(1, Math.max(0, t + (t - near) * local));
    };
    for (let z = 0; z < ZONES; z++) {
      const l = tone(lum[i * ZONES + z]);
      if (tie) zones[z] = 0.6 + lum[i * ZONES + z];
      else zones[z] = o.dark ? 0.14 + l * 0.86 : 0.1 + (1 - l) * 0.9;
    }
    chars[i] = match(zones, seedOf(i));
    colors[i] = tie ? (o.dark ? '#ffb82e' : '#d98200') : pick(o.dark ? FACE_DARK : FACE_LIGHT, tone(avg[i]));
  }
  // Cells on the outline contain a bit of wall, which would leave a pale rim around the photo
  const backdrop = wall.slice();
  for (let i = 0; i < total; i++) {
    const c = i % cols;
    if ((c > 0 && wall[i - 1]) || (c < cols - 1 && wall[i + 1]) || (i >= cols && wall[i - cols]) || (i < total - cols && wall[i + cols])) backdrop[i] = 1;
  }
  return { chars, colors, backdrop };
}

const NONE = 255;
const CODE = 0;
const EDGE = 1;
const CLEAR = 2;

interface EngineOptions {
  cell: Cell;
  /** Show the picture (true) or the characters (false) at rest */
  picture: boolean;
  lens: number;
  /** Color behind the characters (it hides the picture underneath) and of the moving edge */
  paper: string;
  ink: string;
}

/**
 * Drives a canvas that lies on top of a real <img>. Each cell either shows a code
 * character or is cut out so the picture shows through. The pointer flips cells near
 * it, and `sweep` flips them all in a growing circle. The loop sleeps when idle.
 */
export class GlyphCanvas {
  cols = 0;
  rows = 0;
  private ctx: CanvasRenderingContext2D;
  private dpr = 1;
  private family = 'monospace';
  private sample: Sample | null = null;
  private base = new Float32Array(0);
  private shown = new Float32Array(0);
  private drawn = new Uint8Array(0);
  private ticked = new Float32Array(0);
  /** Cells still covered by the previous picture during a swap */
  private old = new Uint8Array(0);
  private wave: { x: number; y: number; start: number; to: number; speed: number } | null = null;
  private pointer: { x: number; y: number } | null = null;
  private raf = 0;
  private last = 0;

  constructor(
    private canvas: HTMLCanvasElement,
    private o: EngineOptions
  ) {
    this.ctx = canvas.getContext('2d')!;
  }

  resize(w: number, h: number, family: string) {
    const { cell } = this.o;
    this.family = family;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.cols = Math.ceil(w / cell.w);
    this.rows = Math.ceil(h / cell.h);
    this.canvas.width = Math.round(w * this.dpr);
    this.canvas.height = Math.round(h * this.dpr);
    const total = this.cols * this.rows;
    const rest = this.o.picture ? 1 : 0;
    this.base = new Float32Array(total).fill(rest);
    this.shown = new Float32Array(total).fill(rest);
    this.drawn = new Uint8Array(total).fill(this.o.picture ? CLEAR : NONE);
    this.ticked = new Float32Array(total);
    this.old = new Uint8Array(total);
    this.wave = null;
    this.prepare();
  }

  private prepare() {
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.ctx.font = `${this.o.cell.font}px ${this.family}`;
    this.ctx.textAlign = 'center';
    this.ctx.textBaseline = 'middle';
  }

  setColors(paper: string, ink: string) {
    this.o.paper = paper;
    this.o.ink = ink;
  }

  setSample(sample: Sample | null) {
    this.sample = sample;
    if (sample?.backdrop && this.o.picture) {
      sample.backdrop.forEach((behind, i) => {
        if (!behind) return;
        this.base[i] = this.shown[i] = 0;
        this.drawn[i] = NONE;
      });
    }
    for (let i = 0; i < this.drawn.length; i++) if (this.drawn[i] !== CLEAR) this.drawn[i] = NONE;
    this.wake();
  }

  /** Swap the characters without redrawing, for cells that aren't showing any yet */
  primeSample(sample: Sample) {
    this.sample = sample;
  }

  /** Cover everything with a snapshot; the next sweep uncovers it cell by cell */
  cover(paint: (ctx: CanvasRenderingContext2D) => void) {
    this.ctx.save();
    paint(this.ctx);
    this.ctx.restore();
    this.old.fill(1);
    this.drawn.fill(NONE);
  }

  /** Flip every cell to the picture (1) or the characters (0) in a circle growing from x, y */
  sweep(x: number, y: number, to: 0 | 1, speed = 900) {
    this.o.picture = to === 1;
    this.wave = { x, y, start: performance.now(), to, speed };
    this.wake();
  }

  settle(to: 0 | 1) {
    this.o.picture = to === 1;
    for (let i = 0; i < this.base.length; i++) this.base[i] = this.shown[i] = this.sample?.backdrop?.[i] ? 0 : to;
    this.old.fill(0);
    this.drawn.fill(NONE);
    this.wave = null;
    this.paintAll();
  }

  point(p: { x: number; y: number } | null) {
    this.pointer = p;
    this.wake();
  }

  wake() {
    if (this.raf) return;
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.frame);
  }

  destroy() {
    cancelAnimationFrame(this.raf);
    this.raf = 0;
  }

  paintAll() {
    for (let i = 0; i < this.base.length; i++) {
      if (!this.old[i]) this.paint(i, this.kind(this.shown[i]), 0);
    }
  }

  private kind(v: number) {
    return v > 0.72 ? CLEAR : v > 0.52 ? EDGE : CODE;
  }

  private paint(i: number, kind: number, now: number) {
    if (kind === this.drawn[i] && kind !== EDGE) return;
    if (kind === EDGE && this.drawn[i] === EDGE && now - this.ticked[i] < 55) return;
    const { cell } = this.o;
    const x = (i % this.cols) * cell.w;
    const y = Math.floor(i / this.cols) * cell.h;
    this.drawn[i] = kind;
    this.ticked[i] = now;
    if (kind === CLEAR) {
      this.ctx.clearRect(x, y, cell.w, cell.h);
      return;
    }
    this.ctx.fillStyle = this.o.paper;
    this.ctx.fillRect(x, y, cell.w, cell.h);
    this.ctx.fillStyle = kind === EDGE ? this.o.ink : (this.sample?.colors[i] ?? '#5488ff');
    this.ctx.fillText(
      kind === EDGE ? randomChar() : (this.sample?.chars[i] ?? randomChar()),
      x + cell.w / 2,
      y + cell.h / 2 + 0.5
    );
  }

  private frame = (now: number) => {
    const dt = Math.min(0.05, (now - this.last) / 1000);
    this.last = now;
    const { cell, lens } = this.o;
    const ease = 1 - Math.exp(-dt * 5.5);
    let busy = false;

    const reach = this.wave ? ((now - this.wave.start) / 1000) * this.wave.speed : 0;
    let covered = false;
    const backdrop = this.sample?.backdrop;

    for (let i = 0; i < this.base.length; i++) {
      const x = (i % this.cols) * cell.w + cell.w / 2;
      const y = Math.floor(i / this.cols) * cell.h + cell.h / 2;

      if (this.wave) {
        const d = Math.hypot(x - this.wave.x, y - this.wave.y);
        if (d < reach) {
          this.base[i] = backdrop?.[i] ? 0 : this.wave.to;
          // Let the front of the circle shimmer through the code that stays
          if (backdrop?.[i] && reach - d < 40) this.shown[i] = 0.62;
          if (this.old[i]) {
            this.old[i] = 0;
            this.shown[i] = 0;
          }
        } else covered = true;
      }
      if (this.old[i]) continue;

      let want = this.base[i];
      if (this.pointer && !backdrop?.[i]) {
        const d = Math.hypot(x - this.pointer.x, y - this.pointer.y);
        if (d < lens) {
          const near = Math.min(1, (1 - d / lens) * 2.2);
          want = want ? 1 - near : near;
        }
      }
      const gap = want - this.shown[i];
      if (Math.abs(gap) > 0.004) {
        this.shown[i] += gap * ease;
        busy = true;
      }
      const kind = this.kind(this.shown[i]);
      if (kind === EDGE) busy = true;
      this.paint(i, kind, now);
    }

    if (this.wave && !covered) this.wave = null;
    this.raf = busy || this.wave ? requestAnimationFrame(this.frame) : 0;
  };
}
