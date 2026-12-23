import { WAVE_SPEED } from '@/components/ui/CodeField';
import { FIRST_TEXT_TONE, TEXT_TONES, TILE_ASPECT, TILE_CHARS, TILE_FLOATS, buildPage, buildShapes, type Letter, type ShapeId, type ShapeSet } from './shapes';
import { EYE, FRAGMENT, VERTEX } from './shaders';

/** Seconds each shape stays. The code gets the most, because people read it */
const HOLD = { first: 2.6, page: 10, shape: 4.4 };
/** Seconds a change takes */
const MORPH = 2;
const TURN = Math.PI * 2;
/** The window as a platform: how far it tips over (in degrees) and its size */
const LAY = 73;
const LAY_SCALE = 0.8;

const hex = (...colors: string[]) => colors.flatMap((c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255));

// Tile colors (navy, cobalt, ice, amber, plate): in shadow, in full light, and their characters
const DARK = {
  shade: hex('#0c1944', '#12298a', '#7f9be0', '#a86200', '#0f2374'),
  lit: hex('#2b51c4', '#4a80ff', '#ffffff', '#ffc552', '#2f66f5'),
  ink: hex('#9dbdff', '#f0f5ff', '#1a45c9', '#2b1a00', '#86abff'),
  amber: hex('#ffb82e', '#2b1a00'),
  cover: 0,
};
const LIGHT = {
  shade: hex('#122a72', '#1a45c9', '#a9c3ff', '#d07c00', '#1a45c9'),
  lit: hex('#3a68ee', '#5c90ff', '#ffffff', '#ffc552', '#3d74ff'),
  ink: hex('#dbe7ff', '#ffffff', '#1a45c9', '#2b1a00', '#9dbdff'),
  amber: hex('#ffb020', '#2b1a00'),
  cover: 1,
};

/** How far each shape turns away from the visitor at rest: sideways, sway, and forward */
const POSE: Record<ShapeId, [number, number, number]> = {
  page: [0, 0, 0],
  brackets: [-0.5, 0.32, 0.2],
  react: [-0.12, 0.3, 0.12],
  next: [-0.48, 0.3, 0.18],
  typescript: [-0.46, 0.3, 0.16],
};

export interface Sculpture {
  show(shape: ShapeId): void;
  setPlaying(playing: boolean): void;
  /** A click wave that started at this viewport point */
  wave(x: number, y: number): void;
  destroy(): void;
}

interface Parts {
  canvas: HTMLCanvasElement;
  /** The box everything fits in. The canvas may be larger, so flying tiles aren't cut off */
  stage: HTMLElement;
  /** Catches drags and clicks while a 3D shape is showing */
  grip: HTMLElement;
  /** The editor window, and the element inside it that holds the code */
  page: HTMLElement;
  code: HTMLElement;
}

interface Options {
  shape: ShapeId;
  playing: boolean;
  reduced: boolean;
  /** The current shape has been shown long enough */
  onNext: () => void;
}

function compile(gl: WebGL2RenderingContext) {
  const program = gl.createProgram()!;
  for (const [type, source] of [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, FRAGMENT],
  ] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    const log = gl.getAttachedShaders(program)?.map((s) => gl.getShaderInfoLog(s)).join('\n');
    throw new Error(`Sculpture shader: ${gl.getProgramInfoLog(program)} ${log}`);
  }
  return program;
}

const SHEET_COLUMNS = 16;
const SHEET_ROWS = Math.ceil(TILE_CHARS.length / SHEET_COLUMNS);
/** Size of a character in its tile, and the line it stands on (from the top) */
const FONT_IN_TILE = 0.8;
const BASELINE = 0.77;

/** Every character drawn once, regular and bold, for the graphics card to copy from */
function drawCharacters(family: string) {
  const h = 96;
  const w = Math.round(h * TILE_ASPECT);
  const sheet = document.createElement('canvas');
  sheet.width = w * SHEET_COLUMNS;
  sheet.height = h * SHEET_ROWS * 2;
  const ctx = sheet.getContext('2d')!;
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, sheet.width, sheet.height);
  ctx.fillStyle = '#fff';
  ctx.textAlign = 'center';
  [400, 600].forEach((weight, set) => {
    ctx.font = `${weight} ${h * FONT_IN_TILE}px ${family}`;
    [...TILE_CHARS].forEach((char, i) => ctx.fillText(char, (i % SHEET_COLUMNS) * w + w / 2, (Math.floor(i / SHEET_COLUMNS) + set * SHEET_ROWS + BASELINE) * h));
  });
  return sheet;
}

/** Where every character of the code is on screen, so its tile can start exactly there */
function readLetters(code: HTMLElement, center: { x: number; y: number }, unit: number, tile: number, family: string) {
  const letters: Letter[] = [];
  const colors: string[] = [];
  const range = document.createRange();
  const ruler = document.createElement('canvas').getContext('2d')!;
  ruler.font = `100px ${family}`;
  const { fontBoundingBoxAscent: up, fontBoundingBoxDescent: down } = ruler.measureText('x');
  const walker = document.createTreeWalker(code, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const node = walker.currentNode as Text;
    const style = getComputedStyle(node.parentElement!);
    let tone = colors.indexOf(style.color);
    if (tone < 0) tone = Math.min(colors.push(style.color), TEXT_TONES) - 1;
    const height = parseFloat(style.fontSize) / FONT_IN_TILE;
    [...node.data].forEach((char, i) => {
      if (!char.trim()) return;
      range.setStart(node, i);
      range.setEnd(node, i + 1);
      const r = range.getBoundingClientRect();
      if (!r.width) return;
      const baseline = r.top + (r.height * up) / (up + down);
      letters.push({
        char,
        tone,
        x: (r.left + r.width / 2 - center.x) / unit,
        y: (center.y - (baseline - (BASELINE - 0.5) * height)) / unit,
        height: height / unit / tile,
      });
    });
  }
  const rgb = colors.slice(0, TEXT_TONES).flatMap((c) => (c.match(/[\d.]+/g) ?? ['128', '128', '128']).slice(0, 3).map((v) => Number(v) / 255));
  return { letters, rgb };
}

const clamp = (v: number, low = 0, high = 1) => Math.min(high, Math.max(low, v));
const smooth = (from: number, to: number, v: number) => {
  const t = clamp((v - from) / (to - from));
  return t * t * (3 - 2 * t);
};
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
/** Rotation as four numbers: first sideways, then forward */
const spin = (yaw: number, pitch: number): [number, number, number, number] => {
  const [sy, cy, sp, cp] = [Math.sin(yaw / 2), Math.cos(yaw / 2), Math.sin(pitch / 2), Math.cos(pitch / 2)];
  return [sp * cy, cp * sy, sp * sy, cp * cy];
};

/**
 * The code in the hero that turns into 3D shapes and back. A few thousand tiles, each
 * with one character, are drawn in one go with plain WebGL (no 3D library).
 * While the code is showing, nothing is drawn: that is the real, selectable text.
 * Returns null when the browser has no WebGL 2.
 */
export function createSculpture({ canvas, stage, grip, page, code }: Parts, options: Options): Sculpture | null {
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true });
  if (!gl) return null;

  const { reduced, onNext } = options;
  let playing = options.playing;
  let shape: ShapeId = 'page';
  let from: ShapeId = 'page';
  let wanted = options.shape;

  let program: WebGLProgram;
  let uniforms: Record<string, WebGLUniformLocation | null> = {};
  let shapes: ShapeSet | null = null;
  let buffers: Partial<Record<ShapeId | 'seeds' | 'corners', WebGLBuffer>> = {};
  let glyphs: WebGLTexture | null = null;
  const family = getComputedStyle(canvas).getPropertyValue('--font-mono').trim() || 'monospace';

  let half = { x: 1, y: 1 };
  /** Middle of the page and of the 3D shapes, from the middle of the canvas */
  let middle = { x: 0, y: 0 };
  let lift = 0;
  let drop = 0;
  let unit = 100;
  let tile = 0;

  let raf = 0;
  let last = 0;
  let clock = 0;
  let held = HOLD.page - HOLD.first;
  let morph = 1;
  let visible = true;
  let lost = false;
  let blank = true;
  let waves: { x: number; y: number; start: number }[] = [];

  // Rotation: a slow sway, plus the pointer, plus what the visitor dragged
  let lean = { x: 0, y: 0 };
  let leanTo = { x: 0, y: 0 };
  const dragged = { yaw: 0, pitch: 0 };
  let speed = { yaw: 0, pitch: 0 };
  let hand: { id: number; x: number; y: number; moved: number; at: number } | null = null;
  let pointer: { x: number; y: number } | null = null;
  let heat = 0;
  let lens = { x: 0, y: 0 };

  const buffer = (data: Float32Array) => {
    const b = gl.createBuffer()!;
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    return b;
  };

  const dropBuffers = () => {
    Object.values(buffers).forEach((b) => gl.deleteBuffer(b));
    buffers = {};
  };

  /** Points the shader at the two shapes it moves between */
  const bind = () => {
    const attribute = (b: WebGLBuffer | undefined, first: number, parts: number) => {
      gl.bindBuffer(gl.ARRAY_BUFFER, b ?? null);
      for (let k = 0; k < parts; k++) {
        gl.enableVertexAttribArray(first + k);
        gl.vertexAttribPointer(first + k, 4, gl.FLOAT, false, parts * 16, k * 16);
        gl.vertexAttribDivisor(first + k, 1);
      }
    };
    gl.bindBuffer(gl.ARRAY_BUFFER, buffers.corners ?? null);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    attribute(buffers[from], 1, TILE_FLOATS / 4);
    attribute(buffers[shape], 4, TILE_FLOATS / 4);
    attribute(buffers.seeds, 7, 1);
  };

  /** Copies the code from the window into tiles. The window has to stand still and upright for that */
  const readPage = () => {
    if (!shapes) return;
    code.getAnimations({ subtree: true }).forEach((a) => a.cancel());
    const { transform } = page.style;
    page.style.transform = 'none';
    const s = stage.getBoundingClientRect();
    const { letters, rgb } = readLetters(code, { x: s.left + s.width / 2, y: s.top + s.height / 2 }, unit, tile, family);
    page.style.transform = transform;
    if (!letters.length) return;
    gl.deleteBuffer(buffers.page ?? null);
    buffers.page = buffer(buildPage(letters, shapes.count));
    gl.uniform3fv(gl.getUniformLocation(program, `uInk[${FIRST_TEXT_TONE}]`), rgb);
  };

  const upload = () => {
    dropBuffers();
    shapes = buildShapes(tile);
    buffers = { ...Object.fromEntries(Object.entries(shapes.tiles).map(([id, data]) => [id, buffer(data)])), seeds: buffer(shapes.seeds) };
    buffers.corners = buffer(new Float32Array([-0.5, -0.5, 0.5, -0.5, -0.5, 0.5, 0.5, 0.5]));
  };

  const paintColors = () => {
    const c = document.documentElement.classList.contains('dark') ? DARK : LIGHT;
    gl.uniform3fv(uniforms.uShade, c.shade);
    gl.uniform3fv(uniforms.uLit, c.lit);
    gl.uniform3fv(uniforms.uInk, c.ink);
    gl.uniform3fv(uniforms.uAmber, c.amber);
    gl.uniform1f(uniforms.uCover, c.cover);
  };

  const loadCharacters = () => {
    gl.deleteTexture(glyphs);
    glyphs = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, glyphs);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, drawCharacters(family));
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const sharper = gl.getExtension('EXT_texture_filter_anisotropic');
    if (sharper) gl.texParameterf(gl.TEXTURE_2D, sharper.TEXTURE_MAX_ANISOTROPY_EXT, 4);
  };

  const start = () => {
    program = compile(gl);
    gl.useProgram(program);
    const total: number = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS);
    uniforms = {};
    for (let i = 0; i < total; i++) {
      const name = gl.getActiveUniform(program, i)!.name.replace('[0]', '');
      uniforms[name] = gl.getUniformLocation(program, name);
    }
    gl.uniform2f(uniforms.uGrid, SHEET_COLUMNS, SHEET_ROWS);
    gl.uniform1f(uniforms.uChars, TILE_CHARS.length);
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.clearColor(0, 0, 0, 0);
    paintColors();
    loadCharacters();
  };

  const measure = () => {
    const c = canvas.getBoundingClientRect();
    const s = stage.getBoundingClientRect();
    if (!c.width || !s.width) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(c.width * dpr);
    canvas.height = Math.round(c.height * dpr);
    gl.viewport(0, 0, canvas.width, canvas.height);
    half = { x: c.width / 2, y: c.height / 2 };
    middle = { x: s.left + s.width / 2 - c.left - half.x, y: half.y - (s.top + s.height / 2 - c.top) };
    unit = Math.min(s.width / 3.1, s.height / 3);
    // The window and the tiles share one camera
    const eye = EYE * unit;
    stage.style.perspective = `${eye}px`;
    // Shapes float near the top. The front edge of the platform ends just inside the bottom
    lift = clamp(s.height / 2 - unit * 1.25, 0, s.height * 0.16);
    const reach = (page.offsetHeight / 2) * LAY_SCALE;
    const angle = (LAY * Math.PI) / 180;
    drop = (s.height / 2 - 10) * (1 - (reach * Math.sin(angle)) / eye) - reach * Math.cos(angle);
    // Characters stay readable: tiles are about 12px high, so small screens get fewer of them
    const next = clamp(12 / unit, 0.065, 0.125);
    if (!shapes || Math.abs(next - tile) > 0.004) {
      tile = next;
      upload();
    }
    readPage();
    bind();
  };

  const toLocal = (x: number, y: number) => {
    const c = canvas.getBoundingClientRect();
    return { x: x - c.left - half.x, y: half.y - (y - c.top) };
  };

  /** Both the page and its tiles tilt a little towards the pointer */
  const tilt = () => ({ yaw: lean.x * 0.24, pitch: lean.y * 0.16 });

  /** Stands the window up or lays it down, in step with the tiles */
  const placePage = () => {
    const lay = shape === 'page' ? (from === 'page' ? 0 : 1 - smooth(0, 0.55, morph)) : from === 'page' ? smooth(0.22, 0.9, morph) : 1;
    const { yaw, pitch } = tilt();
    const deg = 180 / Math.PI;
    page.style.transform = `translate3d(0, ${(lay * drop).toFixed(2)}px, 0) rotateX(${(lay * LAY - pitch * deg * (1 - lay)).toFixed(3)}deg) rotateY(${(yaw * deg * (1 - lay)).toFixed(3)}deg) rotateZ(${(-lean.x * 14 * lay).toFixed(3)}deg) scale(${(1 - lay * (1 - LAY_SCALE)).toFixed(4)})`;
    stage.style.setProperty('--lay', lay.toFixed(3));
    const reading = shape === 'page' && morph >= 1;
    code.style.opacity = reading ? '' : '0';
    page.style.pointerEvents = shape === 'page' ? '' : 'none';
    grip.style.pointerEvents = shape === 'page' ? 'none' : '';
    return reading;
  };

  const draw = (now: number) => {
    if (!shapes) return;
    if (placePage()) {
      if (!blank) gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      blank = true;
      return;
    }
    blank = false;

    const turned = ease(morph);
    const place = (id: ShapeId, extra: number) => {
      if (id === 'page') {
        const { yaw, pitch } = tilt();
        return spin(yaw, pitch);
      }
      const [yaw, sway, pitch] = POSE[id];
      return spin(
        yaw + Math.sin(clock * 0.42) * sway + lean.x * 0.45 + dragged.yaw + extra,
        pitch + Math.sin(clock * 0.57) * 0.07 + lean.y * 0.3 + dragged.pitch
      );
    };
    // From one shape to the next, everything makes a full turn
    gl.uniform4fv(uniforms.uSpinFrom, place(from, turned * TURN));
    gl.uniform4fv(uniforms.uSpinTo, place(shape, (turned - 1) * TURN));
    gl.uniform2f(uniforms.uCenterFrom, middle.x, middle.y + (from === 'page' ? 0 : lift));
    gl.uniform2f(uniforms.uCenterTo, middle.x, middle.y + (shape === 'page' ? 0 : lift));
    gl.uniform2f(uniforms.uPage, Number(from === 'page'), Number(shape === 'page'));
    gl.uniform1f(uniforms.uFloor, -(drop + lift) / unit);

    gl.uniform2f(uniforms.uHalf, half.x, half.y);
    gl.uniform1f(uniforms.uUnit, unit);
    gl.uniform2f(uniforms.uTile, tile * TILE_ASPECT, tile);
    gl.uniform1f(uniforms.uMorph, morph);
    gl.uniform1f(uniforms.uTime, clock);
    gl.uniform3f(uniforms.uPointer, lens.x, lens.y, heat);
    const pause = (id: ShapeId) => (id === 'react' ? 1 : 1.9);
    gl.uniform2f(uniforms.uFlow, pause(from), pause(shape));

    const s = stage.getBoundingClientRect();
    const gone = (window.innerHeight * 0.24 - (s.top + s.height * 0.4)) / (window.innerHeight * 0.5);
    gl.uniform1f(uniforms.uApart, reduced ? 0 : clamp(gone));

    const list = new Float32Array(16);
    waves = waves.filter((w) => (now - w.start) * 0.001 * WAVE_SPEED < 1900);
    waves.forEach((w, i) => {
      const r = (now - w.start) * 0.001 * WAVE_SPEED;
      list.set([w.x, w.y, r, Math.exp(-r / 780)], i * 4);
    });
    gl.uniform4fv(uniforms.uWaves, list);

    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniform1f(uniforms.uHalo, 0);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, shapes.count);
    gl.uniform1f(uniforms.uHalo, 1);
    gl.depthMask(false);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, shapes.count);
    gl.depthMask(true);
  };

  const startMorph = () => {
    from = shape;
    shape = wanted;
    morph = 0;
    held = 0;
    if (from === 'page' || shape === 'page') readPage();
    bind();
  };

  /** Don't take the code away while someone is reading or using it */
  const canHover = window.matchMedia('(hover: hover)').matches;
  const reading = () => shape === 'page' && ((canHover && page.matches(':hover')) || !!page.querySelector(':focus-visible'));

  const frame = (now: number) => {
    raf = 0;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    clock += dt;

    if (morph < 1) {
      // A click during a change speeds it up instead of cutting it off
      morph = Math.min(1, morph + (dt / MORPH) * (wanted !== shape ? 2.4 : 1));
    } else if (wanted !== shape) {
      startMorph();
    } else if (playing && !hand && !reading()) {
      held += dt;
      if (held > (shape === 'page' ? HOLD.page : HOLD.shape)) {
        held = 0;
        onNext();
      }
    }

    const follow = 1 - Math.exp(-dt * 4);
    lean = { x: lean.x + (leanTo.x - lean.x) * follow, y: lean.y + (leanTo.y - lean.y) * follow };
    if (!hand) {
      const friction = Math.exp(-dt * 2.2);
      speed = { yaw: speed.yaw * friction, pitch: speed.pitch * friction };
      // Let go, and it drifts back to face the visitor
      const back = 1 - Math.exp(-dt * 0.9);
      dragged.yaw += speed.yaw * dt + (Math.round(dragged.yaw / TURN) * TURN - dragged.yaw) * back;
      dragged.pitch += speed.pitch * dt - dragged.pitch * back;
    }
    if (pointer) {
      const to = toLocal(pointer.x, pointer.y);
      const chase = heat < 0.02 ? 1 : 1 - Math.exp(-dt * 16);
      lens = { x: lens.x + (to.x - lens.x) * chase, y: lens.y + (to.y - lens.y) * chase };
    }
    heat += ((pointer ? 1 : 0) - heat) * (1 - Math.exp(-dt * 6));

    draw(now);
    wake();
  };

  const wake = () => {
    if (raf || lost || !visible || reduced) return;
    raf = requestAnimationFrame(frame);
  };

  /** With reduced motion there is no loop: one still picture, redrawn when something changes */
  const still = () => {
    if (!reduced || lost) return;
    from = shape = wanted;
    morph = 1;
    clock = 3.4;
    bind();
    draw(performance.now());
  };

  const inStage = (x: number, y: number) => {
    const s = stage.getBoundingClientRect();
    return x > s.left && x < s.right && y > s.top && y < s.bottom;
  };

  const onPointerMove = (e: PointerEvent) => {
    if (hand && e.pointerId === hand.id) {
      const dx = e.clientX - hand.x;
      const dy = e.clientY - hand.y;
      const dt = Math.max(8, e.timeStamp - hand.at) / 1000;
      hand = { ...hand, x: e.clientX, y: e.clientY, moved: hand.moved + Math.hypot(dx, dy), at: e.timeStamp };
      dragged.yaw += dx * 0.011;
      dragged.pitch = clamp(dragged.pitch + dy * 0.008, -1.1, 1.1);
      speed = { yaw: speed.yaw * 0.6 + ((dx * 0.011) / dt) * 0.4, pitch: speed.pitch * 0.6 + ((dy * 0.008) / dt) * 0.4 };
      if (reduced) draw(performance.now());
    }
    if (reduced || e.pointerType === 'touch') return;
    leanTo = { x: e.clientX / window.innerWidth - 0.5, y: e.clientY / window.innerHeight - 0.5 };
    pointer = !hand && inStage(e.clientX, e.clientY) ? { x: e.clientX, y: e.clientY } : null;
  };
  const onLeave = () => {
    pointer = null;
    leanTo = { x: 0, y: 0 };
  };

  let dragMoved = 0;
  const onGrab = (e: PointerEvent) => {
    if (e.button !== 0) return;
    hand = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: 0, at: e.timeStamp };
    speed = { yaw: 0, pitch: 0 };
    held = 0;
    grip.setPointerCapture(e.pointerId);
  };
  const onRelease = () => {
    dragMoved = hand?.moved ?? 0;
    hand = null;
  };
  const onClick = (e: MouseEvent) => {
    // Turning the shape around is not a click: no wave, no change of shape
    if (dragMoved > 6) e.stopPropagation();
    else onNext();
  };

  const redraw = () => {
    if (reduced) still();
    else if (!raf) draw(performance.now());
  };
  const onLost = (e: Event) => {
    e.preventDefault();
    lost = true;
    cancelAnimationFrame(raf);
    raf = 0;
  };
  const onRestored = () => {
    lost = false;
    glyphs = null;
    buffers = {};
    shapes = null;
    start();
    measure();
    if (reduced) still();
    else wake();
  };

  start();
  measure();

  const themes = new MutationObserver(() => {
    if (lost) return;
    paintColors();
    readPage();
    bind();
    redraw();
  });
  themes.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
  const sizes = new ResizeObserver(() => {
    if (lost) return;
    measure();
    redraw();
  });
  sizes.observe(canvas);
  sizes.observe(stage);
  const views = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) {
      last = performance.now();
      wake();
    } else {
      cancelAnimationFrame(raf);
      raf = 0;
    }
  });
  views.observe(canvas);

  canvas.addEventListener('webglcontextlost', onLost);
  canvas.addEventListener('webglcontextrestored', onRestored);
  window.addEventListener('pointermove', onPointerMove, { passive: true });
  document.addEventListener('pointerleave', onLeave);
  grip.addEventListener('pointerdown', onGrab);
  grip.addEventListener('pointerup', onRelease);
  grip.addEventListener('pointercancel', onRelease);
  grip.addEventListener('click', onClick);

  last = performance.now();
  if (reduced) still();
  else wake();

  return {
    show(next) {
      if (next === wanted) return;
      wanted = next;
      still();
    },
    setPlaying(next) {
      playing = next;
      held = 0;
    },
    wave(x, y) {
      if (reduced) return;
      waves = [...waves.slice(-3), { ...toLocal(x, y), start: performance.now() }];
    },
    destroy() {
      cancelAnimationFrame(raf);
      themes.disconnect();
      sizes.disconnect();
      views.disconnect();
      canvas.removeEventListener('webglcontextlost', onLost);
      canvas.removeEventListener('webglcontextrestored', onRestored);
      window.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('pointerleave', onLeave);
      grip.removeEventListener('pointerdown', onGrab);
      grip.removeEventListener('pointerup', onRelease);
      grip.removeEventListener('pointercancel', onRelease);
      grip.removeEventListener('click', onClick);
      dropBuffers();
      gl.deleteTexture(glyphs);
      gl.deleteProgram(program);
      // Browsers allow few 3D canvases at once, so give this one back when it has left the page
      window.setTimeout(() => {
        if (!canvas.isConnected) gl.getExtension('WEBGL_lose_context')?.loseContext();
      });
    },
  };
}
