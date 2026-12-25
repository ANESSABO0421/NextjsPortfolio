// One quad, bent like paper, drawn once per sheet. World units are CSS pixels
// at z = 0, so layout measured in the DOM can be used here without conversion.

export const vertex = /* glsl */ `#version 300 es
precision highp float;

layout(location = 0) in vec2 aGrid;   // -0.5…0.5
layout(location = 1) in vec4 aPlace;  // xyz, sheet height
layout(location = 2) in vec4 aTurn;   // quaternion
layout(location = 3) in vec4 aBend;   // curl, ripple, ripple phase, direction
layout(location = 4) in vec4 aFace;   // slot centre on the wall (uv), form, stock
layout(location = 5) in vec4 aMix;    // sentence, film, softness, printed

uniform vec2 uSize;
uniform float uEye;       // distance from the camera to z = 0
uniform float uShadow;    // 1 while drawing shadows
uniform vec4 uFloor;      // plane z, light slope xy, strength
uniform vec2 uPile;       // index of the first sheet in this draw, total

out vec2 vSheet;
out vec3 vNormal;
out vec3 vWorld;
out float vDrop;
flat out vec4 vFace;
flat out vec4 vMix;

const float A4 = 0.70710678;

vec3 turn(vec4 q, vec3 v) { return v + 2.0 * cross(q.xyz, cross(q.xyz, v) + q.w * v); }

// Paper only bends in one direction at a time and never stretches: walk along
// the curve and add up small straight steps.
float slope(float x) { return aBend.x * x + aBend.y * (sin(5.0 * x + aBend.z) - sin(aBend.z)); }

void main() {
  float room = aMix.z * 1.6 + 0.008;
  vec2 p = aGrid * (vec2(A4, 1.0) + 2.0 * room);
  vSheet = p;

  vec2 along = vec2(cos(aBend.w), sin(aBend.w));
  vec2 across = vec2(-along.y, along.x);
  float u = dot(p, along);
  float stride = u / 8.0;
  vec2 walk = vec2(0.0);
  for (int i = 0; i < 8; i++) {
    float a = slope((float(i) + 0.5) * stride);
    walk += vec2(cos(a), sin(a)) * stride;
  }
  float a = slope(u);
  vec3 bent = vec3(along * walk.x + across * dot(p, across), walk.y);
  vec3 normal = vec3(-along * sin(a), cos(a));

  vec3 world = aPlace.xyz + turn(aTurn, bent * aPlace.w);
  vNormal = turn(aTurn, normal);
  vDrop = 0.0;
  if (uShadow > 0.5) {
    vDrop = max(world.z - uFloor.x, 0.0);
    world.xy += uFloor.yz * vDrop;
    world.z = uFloor.x;
  }
  vWorld = world;
  vFace = aFace;
  vMix = aMix;

  // Sheets are sorted from back to front and each gets its own thin slice of
  // the depth buffer. A sheet can hide its own far side, but two sheets never
  // cut through each other, so soft edges always blend cleanly.
  float away = max(uEye - world.z, 1.0);
  float within = clamp(away / (uEye * 3.0), 0.0, 1.0);
  float slice = (uPile.x + float(gl_InstanceID) + 1.0 - within) / uPile.y;
  gl_Position = vec4(world.xy * 2.0 * uEye / uSize, (1.0 - 2.0 * slice) * away, away);
}`;

export const fragment = /* glsl */ `#version 300 es
precision highp float;

in vec2 vSheet;
in vec3 vNormal;
in vec3 vWorld;
in float vDrop;
flat in vec4 vFace;
flat in vec4 vMix;

uniform sampler2D uForms;
uniform sampler2D uSentence;
uniform sampler2D uFilm;
uniform vec2 uAtlas;        // columns, rows
uniform vec2 uSlotX;        // one sheet's short edge, in wall uv
uniform vec2 uSlotY;        // one sheet's long edge, in wall uv
uniform vec3 uStock[6];
uniform vec3 uGround;
uniform float uShadow;
uniform vec4 uFloor;
uniform float uPresence;

out vec4 outColor;

const float A4 = 0.70710678;

void main() {
  vec2 edge = abs(vSheet) - vec2(A4, 1.0) * 0.5;
  float d = max(edge.x, edge.y);
  float aa = max(fwidth(d), 1e-5);

  if (uShadow > 0.5) {
    float soft = 0.02 + vDrop * 0.00055 + vMix.z;
    float cover = 1.0 - smoothstep(-soft, soft, d);
    float fade = uFloor.w / (1.0 + vDrop * 0.0032);
    cover *= fade * uPresence;
    outColor = vec4(uGround * 0.16 * cover, cover);
    return;
  }

  float soft = max(aa * 0.75, vMix.z);
  float cover = 1.0 - smoothstep(-soft, soft, d);
  if (cover < 0.004) discard;

  bool face = gl_FrontFacing;
  vec2 uv = vec2(vSheet.x / A4 + 0.5, vSheet.y + 0.5);
  float side = face ? 1.0 : -1.0;
  float bias = clamp(log2(1.0 + vMix.z * 260.0), 0.0, 5.0);

  vec2 cell = vec2(mod(vFace.z, uAtlas.x), floor(vFace.z / uAtlas.x));
  vec2 inCell = clamp(uv, 0.003, 0.997);
  vec4 print = texture(uForms, vec2(cell.x + inCell.x, uAtlas.y - 1.0 - cell.y + inCell.y) / uAtlas, bias);
  vec3 marks = print.rgb / max(print.a, 0.02);
  vec3 stock = uStock[int(vFace.w)];

  vec2 wall = vFace.xy + side * vSheet.x * uSlotX + vSheet.y * uSlotY;
  vec3 colour;
  float flatten;
  if (face) {
    float printed = step(1.0 - uv.y, vMix.w);
    colour = mix(stock * mix(vec3(1.0), marks, printed), texture(uSentence, wall).rgb, vMix.x);
    flatten = vMix.x;
  } else {
    vec3 blank = stock * mix(vec3(1.0), marks, 0.09);
    colour = mix(blank, texture(uFilm, wall).rgb, vMix.y);
    flatten = vMix.y;
  }
  cover *= mix(smoothstep(0.35, 0.65, print.a), 1.0, max(flatten, vMix.x));

  // Soft window light from the upper left; shade picks up the pink of the room.
  vec3 n = normalize(vNormal) * side;
  float light = dot(n, normalize(vec3(-0.42, 0.58, 0.70)));
  float lit = smoothstep(-0.65, 0.74, light);
  vec3 shade = mix(uGround * 0.86, vec3(0.86), 0.42);
  vec3 toned = colour * mix(shade, vec3(1.0), lit);
  toned += pow(max(light, 0.0), 24.0) * 0.05;
  // Flat on the wall the print and the film show their true colours.
  colour = mix(toned, colour, flatten * smoothstep(0.55, 1.0, n.z));

  // Colour may never exceed coverage: Safari shows the overflow as cyan specks.
  cover = clamp(cover * uPresence, 0.0, 1.0);
  outColor = vec4(min(colour, 1.0) * cover, cover);
}`;
