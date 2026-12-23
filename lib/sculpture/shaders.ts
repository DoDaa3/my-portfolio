/** Distance of the camera, in shape units. Lower = stronger perspective */
export const EYE = 4.6;
/** Tile colors: five solid ones, then the text colors of the page (see shapes.ts) */
const TONES = 13;

/**
 * Places one tile. Everything that moves is worked out here, on the graphics card:
 * letters leaving the page, the flight from one shape to the next, the tiles that flip
 * under the cursor, the click waves that run through, and the light on the surface.
 */
export const VERTEX = `#version 300 es
precision highp float;
layout(location = 0) in vec2 corner;
layout(location = 1) in vec4 fromPlace;
layout(location = 2) in vec4 fromTurn;
layout(location = 3) in vec4 fromInk;
layout(location = 4) in vec4 toPlace;
layout(location = 5) in vec4 toTurn;
layout(location = 6) in vec4 toInk;
layout(location = 7) in vec4 seed;

uniform vec2 uHalf;        // half the canvas, in px
uniform vec2 uCenterFrom;  // middle of each shape, from the middle of the canvas, in px
uniform vec2 uCenterTo;
uniform vec4 uSpinFrom;    // rotation of each shape
uniform vec4 uSpinTo;
uniform vec2 uPage;        // 1 when the first or second shape is the page of code
uniform float uUnit;       // px per shape unit
uniform vec2 uTile;        // tile size in shape units
uniform float uMorph;      // 0 = first shape, 1 = second shape
uniform float uTime;
uniform float uFloor;      // height of the window when it lies down
uniform float uApart;      // 0 = whole, 1 = drifted apart
uniform vec3 uPointer;     // x, y in px and strength
uniform vec4 uWaves[4];    // x, y, radius in px and strength
uniform vec2 uFlow;        // pause between two lights, for both shapes
uniform float uHalo;       // 1 = draw the glow around lit tiles instead of the tiles
uniform vec3 uShade[${TONES}];
uniform vec3 uLit[${TONES}];
uniform vec3 uInk[${TONES}];
uniform vec3 uAmber[2];
uniform float uChars;

out vec2 vUv;
flat out float vChar;
flat out vec3 vFace;
flat out vec3 vInk;
flat out float vGlow;
flat out float vSolid;

const float PI = 3.14159265;

vec3 turn(vec4 q, vec3 v) { return v + 2.0 * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
vec4 both(vec4 a, vec4 b) { return vec4(a.w * b.xyz + b.w * a.xyz + cross(a.xyz, b.xyz), a.w * b.w - dot(a.xyz, b.xyz)); }

vec4 project(vec3 p, vec2 center) {
  float w = (${EYE.toFixed(2)} - p.z) / ${EYE.toFixed(2)};
  return vec4((p.xy * uUnit + center * w) / uHalf, -p.z * 0.14, w);
}

// Where a tile belongs, and how much of its size it has there.
// Dust has no fixed place: it keeps rising from the window into the shape
vec4 home(vec3 place, float flow) {
  if (flow > -1.5) return vec4(place, 1.0);
  float life = fract(uTime * (0.09 + 0.11 * seed.w) + seed.x * 0.5 + 0.5);
  float narrow = 1.0 - life * 0.6;
  return vec4(place.x * narrow, mix(uFloor, -0.15, life), place.z * narrow, sin(life * PI));
}

// A light with a bright head and a fading tail
float comet(float flow, float pause) {
  if (flow < 0.0) return 0.0;
  float behind = mod(uTime * 0.24 - flow, pause);
  return exp(-behind * 20.0);
}

void main() {
  // Tiles leave one after the other. Code leaves and lands line by line
  vec2 spotOnPage = uPage.x > 0.5 ? fromPlace.xy : toPlace.xy;
  float order = mix(seed.w, clamp(0.5 - spotOnPage.y * 0.55 + spotOnPage.x * 0.12, 0.0, 1.0), 0.7 * max(uPage.x, uPage.y));
  float p = clamp(uMorph * 1.65 - order * 0.65, 0.0, 1.0);
  p = p * p * p * (p * (p * 6.0 - 15.0) + 10.0);
  float air = sin(p * PI);

  vec4 a = home(fromPlace.xyz, fromInk.y);
  vec4 b = home(toPlace.xyz, toInk.y);
  vec3 pos = mix(turn(uSpinFrom, a.xyz), turn(uSpinTo, b.xyz), p);
  vec4 qa = both(uSpinFrom, fromTurn);
  vec4 qb = both(uSpinTo, toTurn);
  vec4 q = normalize(mix(qa, dot(qa, qb) < 0.0 ? -qb : qb, p));
  vec2 size = mix(vec2(fromInk.w, fromPlace.w) * a.w, vec2(toInk.w, toPlace.w) * b.w, p) * uTile;
  vec2 center = mix(uCenterFrom, uCenterTo, p);

  // Letters on the page are only a character. They turn into tiles as they lift off
  float solid = 1.0;
  if (fromInk.x > 4.5) solid = smoothstep(0.02, 0.3, p);
  if (toInk.x > 4.5) solid = min(solid, 1.0 - smoothstep(0.75, 0.99, p));

  // In the air: out, and around the middle
  vec3 away = normalize(pos + seed.xyz * 0.7);
  pos += (away * 0.45 + seed.xyz * 0.3) * air;
  pos.z += 0.35 * air * max(uPage.x, uPage.y);
  float swirl = air * (1.3 + seed.x * 0.7);
  pos.xz = mat2(cos(swirl), sin(swirl), -sin(swirl), cos(swirl)) * pos.xz;

  // Scrolling away takes the shape apart
  pos += (away * 1.5 + seed.xyz * 0.9) * uApart * uApart * solid;

  vec4 spot = project(pos, center);
  vec2 px = spot.xy / spot.w * uHalf;
  vec2 gap = px - uPointer.xy;
  float near = uPointer.z * exp(-dot(gap, gap) / 2600.0) * (1.0 - air) * solid;

  float push = 0.0;
  float hot = 0.0;
  float roll = 0.0;
  for (int i = 0; i < 4; i++) {
    float behind = uWaves[i].z - distance(px, uWaves[i].xy);
    if (uWaves[i].w <= 0.0 || behind < -42.0 || behind > 420.0) continue;
    float envelope = (behind < 0.0 ? 1.0 + behind / 42.0 : exp(-behind / 130.0)) * uWaves[i].w * solid;
    float crest = cos(behind / 84.0 * 2.0 * PI);
    push += crest * envelope;
    hot = max(hot, behind < 34.0 ? max(0.0, crest) * envelope : 0.0);
    roll += 2.0 * PI * smoothstep(0.0, 210.0 + seed.w * 120.0, behind) * step(0.5, solid);
  }

  vec3 n = turn(q, vec3(0.0, 0.0, 1.0));
  pos += n * (near * 0.14 + push * 0.13);

  // Around the tile's own middle. Every full turn ends where it started
  float flip = PI * smoothstep(0.22, 0.6, near) + roll + 2.0 * PI * p * (1.0 + floor(seed.w * 2.0)) + seed.x * 5.0 * uApart * solid;
  float c = cos(flip);
  float s = sin(flip);

  float glow = mix(comet(fromInk.y, uFlow.x), comet(toInk.y, uFlow.y), p) * (1.0 - air);
  glow = clamp(max(glow, hot * 1.3), 0.0, 1.0) * solid;
  vGlow = glow;
  vSolid = solid;
  vUv = corner + 0.5;

  if (uHalo > 0.5) {
    spot = project(pos, center);
    spot.xy += corner * uUnit * uTile.y * 6.0 / uHalf * spot.w;
    spot.z -= 0.06 * spot.w;
    gl_Position = glow < 0.05 || size.y <= 0.0 ? vec4(2.0, 2.0, 2.0, 1.0) : spot;
    return;
  }

  vec2 local = corner * size * mix(1.0, 0.93, solid);
  vec3 world = pos + turn(q, vec3(local.x, local.y * c, local.y * s));
  gl_Position = project(world, center);

  // One light per tile. A small random tilt makes them sparkle while the shape turns
  vec3 normal = normalize(turn(q, vec3(0.0, -s, c)) + seed.xyz * 0.07);
  vec3 view = normalize(vec3(0.0, 0.0, ${EYE.toFixed(2)}) - world);
  bool behindTile = dot(normal, view) < 0.0;
  if (behindTile) normal = -normal;
  vec3 key = normalize(vec3(-0.45, 0.75, 0.8));
  float light = 0.1 + 0.78 * max(dot(normal, key), 0.0) + 0.22 * max(dot(normal, vec3(0.9, -0.1, 0.42)), 0.0);
  float shine = pow(max(dot(reflect(-key, normal), view), 0.0), 26.0) * 0.55;
  float rim = pow(1.0 - max(dot(normal, view), 0.0), 3.0) * 0.3;

  int ta = int(fromInk.x + 0.5);
  int tb = int(toInk.x + 0.5);
  // The page has no tile color of its own, so its letters take the color of the other shape
  vec3 faceA = mix(uShade[ta > 4 ? tb : ta], uLit[ta > 4 ? tb : ta], light);
  vec3 faceB = mix(uShade[tb > 4 ? ta : tb], uLit[tb > 4 ? ta : tb], light);
  vec3 face = mix(faceA, faceB, p);
  vec3 ink = mix(uInk[ta], uInk[tb], p);

  // The other side of a tile: bright when it was flipped, dark when it is the inside of the shape
  float moved = clamp(near * 4.0 + air * 3.0 + step(0.02, abs(push)) + uApart * 3.0, 0.0, 1.0);
  if (behindTile) {
    face = mix(face * 0.3, seed.w > 0.72 ? mix(uAmber[0] * 0.7, uAmber[0], light) : mix(uShade[2], uLit[2], light), moved);
    ink = mix(ink * 0.3, seed.w > 0.72 ? uAmber[1] : uInk[2], moved);
  }
  face += uLit[1] * (shine + rim);
  vFace = mix(face, uAmber[0] * (0.85 + 0.35 * light), glow);
  vInk = mix(ink, uAmber[1], glow);

  // Keep characters upright on the other side, and let moving tiles spell nonsense
  if (behindTile) {
    if (c < 0.0) vUv.y = 1.0 - vUv.y;
    else vUv.x = 1.0 - vUv.x;
  }
  float busy = step(0.12, max(max(near, air), max(hot, uApart * solid)));
  float random = floor(fract(sin(dot(seed.xy, vec2(12.9898, 78.233)) + floor(uTime * 14.0) * 0.731) * 43758.5453) * (uChars - 1.0));
  vChar = mix(p < 0.5 ? fromInk.z : toInk.z, random, busy);
}
`;

export const FRAGMENT = `#version 300 es
precision highp float;
in vec2 vUv;
flat in float vChar;
flat in vec3 vFace;
flat in vec3 vInk;
flat in float vGlow;
flat in float vSolid;

uniform sampler2D uGlyphs; // regular characters, then the same ones in bold
uniform vec2 uGrid;        // columns and rows of one of those two sets
uniform float uHalo;
uniform float uCover;      // how much the glow covers what is behind it (light page) or adds to it (dark page)
uniform vec3 uAmber[2];

out vec4 color;

float glyph(float set) {
  vec2 cell = vec2(mod(vChar, uGrid.x), floor(vChar / uGrid.x) + set * uGrid.y);
  return texture(uGlyphs, (cell + vec2(vUv.x, 1.0 - vUv.y)) / vec2(uGrid.x, uGrid.y * 2.0)).r;
}

void main() {
  if (uHalo > 0.5) {
    float d = clamp(1.0 - length(vUv - 0.5) * 2.0, 0.0, 1.0);
    float a = d * d * vGlow * mix(0.05, 0.022, uCover);
    color = vec4(uAmber[0] * a, a * uCover);
    return;
  }
  float ink = mix(glyph(0.0), glyph(1.0), vSolid);
  float alpha = mix(ink, 1.0, vSolid);
  if (alpha < 0.01) discard;
  color = vec4(mix(vInk, mix(vFace, vInk, ink), vSolid) * alpha, alpha);
}
`;
