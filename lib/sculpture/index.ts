import { WAVE_SPEED } from '@/components/ui/CodeField';
import { TILE_ASPECT, TILE_CHARS, TILE_FLOATS, buildShapes, type ShapeId, type ShapeSet } from './shapes';
import { FRAGMENT, VERTEX } from './shaders';

/** Seconds a shape stays before the next one, and how long the change takes */
const HOLD = 4.6;
const MORPH = 1.9;
const TURN = Math.PI * 2;

const hex = (...colors: string[]) => colors.flatMap((c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255));

// Tile colors (navy, cobalt, ice, amber, plate): in shadow, in full light, and their characters
const DARK = {
  shade: hex('#0c1944', '#12298a', '#7f9be0', '#a86200', '#0f2374'),
  lit: hex('#2b51c4', '#4a80ff', '#ffffff', '#ffc552', '#2f66f5'),
  ink: hex('#9dbdff', '#f0f5ff', '#1a45c9', '#2b1a00', '#86abff'),
  amber: hex('#ffb82e', '#2b1a00'),
  solid: 0,
};
const LIGHT = {
  shade: hex('#122a72', '#1a45c9', '#a9c3ff', '#d07c00', '#1a45c9'),
  lit: hex('#3a68ee', '#5c90ff', '#ffffff', '#ffc552', '#3d74ff'),
  ink: hex('#dbe7ff', '#ffffff', '#1a45c9', '#2b1a00', '#9dbdff'),
  amber: hex('#ffb020', '#2b1a00'),
  solid: 1,
};

/** How far each shape turns away from the visitor at rest: sideways, sway, and forward */
const POSE: Record<ShapeId | 'sheet', [number, number, number]> = {
  sheet: [0, 0, 0],
  code: [-0.5, 0.32, 0.2],
  react: [-0.12, 0.3, 0.06],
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

/** Every character drawn once, for the graphics card to copy from */
function drawCharacters(family: string) {
  const h = 96;
  const w = Math.round(h * TILE_ASPECT);
  const sheet = document.createElement('canvas');
  sheet.width = w * SHEET_COLUMNS;
  sheet.height = h * SHEET_ROWS;
  const ctx = sheet.getContext('2d')!;
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, sheet.width, sheet.height);
  ctx.fillStyle = '#fff';
  ctx.font = `600 ${h * 0.8}px ${family}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  [...TILE_CHARS].forEach((char, i) => ctx.fillText(char, (i % SHEET_COLUMNS) * w + w / 2, Math.floor(i / SHEET_COLUMNS) * h + h * 0.52));
  return sheet;
}

/**
 * The 3D object in the hero: a few thousand tiles, each with a code character, drawn in
 * one go with plain WebGL (no 3D library). `stage` is the box the object fits in; the
 * canvas may be larger so flying tiles aren't cut off.
 * Returns null when the browser has no WebGL 2.
 */
export function createSculpture(canvas: HTMLCanvasElement, stage: HTMLElement, options: Options): Sculpture | null {
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true });
  if (!gl) return null;

  const { reduced, onNext } = options;
  let playing = options.playing;
  let shape = options.shape;
  let wanted = options.shape;

  let program: WebGLProgram;
  let uniforms: Record<string, WebGLUniformLocation | null> = {};
  let shapes: ShapeSet | null = null;
  let buffers: Partial<Record<ShapeId | 'sheet' | 'seeds' | 'corners', WebGLBuffer>> = {};
  let glyphs: WebGLTexture | null = null;
  let from: ShapeId | 'sheet' = 'sheet';

  let half = { x: 1, y: 1 };
  let center = { x: 0, y: 0 };
  let unit = 100;
  let tile = 0;

  let raf = 0;
  let last = 0;
  let clock = 0;
  let held = 0;
  let morph = 0;
  let alpha = 0;
  let visible = true;
  let lost = false;
  let waves: { x: number; y: number; start: number }[] = [];

  // Rotation: a slow sway, plus the pointer, plus what the visitor dragged
  let lean = { x: 0, y: 0 };
  let leanTo = { x: 0, y: 0 };
  let dragged = { yaw: 0, pitch: 0 };
  let speed = { yaw: 0, pitch: 0 };
  let grip: { id: number; x: number; y: number; moved: number; at: number } | null = null;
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

  const upload = () => {
    dropBuffers();
    shapes = buildShapes(tile);
    buffers = { ...Object.fromEntries(Object.entries(shapes.tiles).map(([id, data]) => [id, buffer(data)])), sheet: buffer(shapes.sheet), seeds: buffer(shapes.seeds) };
    buffers.corners = buffer(new Float32Array([-0.5, -0.5, 0.5, -0.5, -0.5, 0.5, 0.5, 0.5]));
    bind();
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

  const paintColors = () => {
    const c = document.documentElement.classList.contains('dark') ? DARK : LIGHT;
    gl.uniform3fv(uniforms.uShade, c.shade);
    gl.uniform3fv(uniforms.uLit, c.lit);
    gl.uniform3fv(uniforms.uInk, c.ink);
    gl.uniform3fv(uniforms.uAmber, c.amber);
    gl.uniform1f(uniforms.uSolid, c.solid);
  };

  const loadCharacters = () => {
    const family = getComputedStyle(canvas).getPropertyValue('--font-mono').trim() || 'monospace';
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
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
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
    center = { x: s.left + s.width / 2 - c.left - half.x, y: half.y - (s.top + s.height * 0.46 - c.top) };
    unit = Math.min(s.width / 3.1, s.height / 2.2);
    // Characters stay readable: tiles are about 12px high, so small screens get fewer of them
    const next = Math.min(0.125, Math.max(0.07, 12 / unit));
    if (!shapes || Math.abs(next - tile) > 0.006) {
      tile = next;
      upload();
    }
  };

  const toLocal = (x: number, y: number) => {
    const c = canvas.getBoundingClientRect();
    return { x: x - c.left - half.x, y: half.y - (y - c.top) };
  };

  const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

  const draw = (now: number) => {
    if (!shapes) return;
    const turned = ease(morph);
    const pose = POSE[from].map((v, i) => v + (POSE[shape][i] - v) * turned);
    const yaw = pose[0] + Math.sin(clock * 0.42) * pose[1] + lean.x * 0.45 + dragged.yaw + (from === 'sheet' ? 0 : turned * TURN);
    const pitch = pose[2] + Math.sin(clock * 0.57) * 0.07 + lean.y * 0.3 + dragged.pitch;
    const [cy, sy, cx, sx] = [Math.cos(yaw), Math.sin(yaw), Math.cos(pitch), Math.sin(pitch)];
    gl.uniformMatrix3fv(uniforms.uSpin, false, [cy, sx * sy, -cx * sy, 0, cx, sx, sy, -sx * cy, cx * cy]);

    gl.uniform2f(uniforms.uHalf, half.x, half.y);
    gl.uniform2f(uniforms.uCenter, center.x, center.y);
    gl.uniform1f(uniforms.uUnit, unit);
    gl.uniform2f(uniforms.uTile, tile * TILE_ASPECT, tile);
    gl.uniform1f(uniforms.uMorph, morph);
    gl.uniform1f(uniforms.uTime, clock);
    gl.uniform1f(uniforms.uAlpha, alpha);
    gl.uniform3f(uniforms.uPointer, lens.x, lens.y, heat);
    const pause = (id: ShapeId | 'sheet') => (id === 'react' ? 1 : 1.9);
    gl.uniform2f(uniforms.uFlow, pause(from), pause(shape));

    const s = stage.getBoundingClientRect();
    const gone = (window.innerHeight * 0.24 - (s.top + s.height / 2)) / (window.innerHeight * 0.5);
    gl.uniform1f(uniforms.uApart, reduced ? 0 : Math.min(1, Math.max(0, gone)));

    const list = new Float32Array(16);
    waves = waves.filter((w) => (now - w.start) * 0.001 * WAVE_SPEED < 1900);
    waves.forEach((w, i) => {
      const r = (now - w.start) * 0.001 * WAVE_SPEED;
      list.set([w.x, w.y, r, Math.exp(-r / 780)], i * 4);
    });
    gl.uniform4fv(uniforms.uWaves, list);

    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniform1f(uniforms.uHalo, 0);
    gl.disable(gl.BLEND);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, shapes.count);
    gl.uniform1f(uniforms.uHalo, 1);
    gl.enable(gl.BLEND);
    gl.depthMask(false);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, shapes.count);
    gl.depthMask(true);
  };

  const startMorph = () => {
    from = shape;
    shape = wanted;
    morph = 0;
    held = 0;
    bind();
  };

  const frame = (now: number) => {
    raf = 0;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    clock += dt;
    alpha = Math.min(1, alpha + dt * 2.2);

    if (morph < 1) {
      // A click during a change speeds it up instead of cutting it off
      if (alpha > 0.7) morph = Math.min(1, morph + (dt / MORPH) * (wanted !== shape ? 2.4 : 1));
    } else if (wanted !== shape) {
      startMorph();
    } else if (playing && !grip) {
      held += dt;
      if (held > HOLD) {
        held = 0;
        onNext();
      }
    }

    const follow = 1 - Math.exp(-dt * 4);
    lean = { x: lean.x + (leanTo.x - lean.x) * follow, y: lean.y + (leanTo.y - lean.y) * follow };
    if (!grip) {
      const friction = Math.exp(-dt * 2.2);
      speed = { yaw: speed.yaw * friction, pitch: speed.pitch * friction };
      // Let go, and it drifts back to face the visitor
      const home = 1 - Math.exp(-dt * 0.9);
      dragged.yaw += speed.yaw * dt + (Math.round(dragged.yaw / TURN) * TURN - dragged.yaw) * home;
      dragged.pitch += speed.pitch * dt - dragged.pitch * home;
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
    morph = alpha = 1;
    clock = 1.2;
    bind();
    draw(performance.now());
  };

  const inStage = (x: number, y: number) => {
    const s = stage.getBoundingClientRect();
    return x > s.left && x < s.right && y > s.top && y < s.bottom;
  };

  const onPointerMove = (e: PointerEvent) => {
    if (grip && e.pointerId === grip.id) {
      const dx = e.clientX - grip.x;
      const dy = e.clientY - grip.y;
      const dt = Math.max(8, e.timeStamp - grip.at) / 1000;
      grip = { ...grip, x: e.clientX, y: e.clientY, moved: grip.moved + Math.hypot(dx, dy), at: e.timeStamp };
      dragged.yaw += dx * 0.011;
      dragged.pitch = Math.min(1.1, Math.max(-1.1, dragged.pitch + dy * 0.008));
      speed = { yaw: speed.yaw * 0.6 + ((dx * 0.011) / dt) * 0.4, pitch: speed.pitch * 0.6 + ((dy * 0.008) / dt) * 0.4 };
      if (reduced) draw(performance.now());
    }
    if (reduced || e.pointerType === 'touch') return;
    leanTo = { x: e.clientX / window.innerWidth - 0.5, y: e.clientY / window.innerHeight - 0.5 };
    pointer = !grip && inStage(e.clientX, e.clientY) ? { x: e.clientX, y: e.clientY } : null;
  };
  const onPointerDown = (e: PointerEvent) => {
    if (e.button !== 0) return;
    grip = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: 0, at: e.timeStamp };
    speed = { yaw: 0, pitch: 0 };
    stage.setPointerCapture(e.pointerId);
    held = 0;
  };
  const onPointerUp = () => {
    grip = null;
  };
  const onLeave = () => {
    pointer = null;
    leanTo = { x: 0, y: 0 };
  };

  let dragMoved = 0;
  const trackDrag = () => {
    dragMoved = grip?.moved ?? 0;
  };
  const onClick = (e: MouseEvent) => {
    // Turning the shape around is not a click: no wave, no change of shape
    if (dragMoved > 6) e.stopPropagation();
    else onNext();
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
    still();
  });
  themes.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
  const sizes = new ResizeObserver(() => {
    if (lost) return;
    measure();
    if (reduced) still();
    else if (!raf) draw(performance.now());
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
  stage.addEventListener('pointerdown', onPointerDown);
  stage.addEventListener('pointerup', trackDrag);
  stage.addEventListener('pointerup', onPointerUp);
  stage.addEventListener('pointercancel', onPointerUp);
  stage.addEventListener('click', onClick);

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
      stage.removeEventListener('pointerdown', onPointerDown);
      stage.removeEventListener('pointerup', trackDrag);
      stage.removeEventListener('pointerup', onPointerUp);
      stage.removeEventListener('pointercancel', onPointerUp);
      stage.removeEventListener('click', onClick);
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
