import { createTexture, FrameWatch, linkProgram, uploadTexture, type Picture } from "@/lib/gl";

/**
 * Curved screens on a tilted ring around a person, who rests his arms on the
 * one in front. One quad, bent round the ring in the vertex shader and drawn
 * once per screen. All the films arrive tiled in a single video; whichever
 * screen is in front also gets its own sharper one. World units are css pixels
 * at z = 0, where he stands.
 */

const vertex = /* glsl */ `#version 300 es
precision highp float;
layout(location = 0) in vec2 aGrid;    // -0.5…0.5
layout(location = 1) in vec4 aScreen;  // angle on the ring, zoom, tile, presence

uniform vec2 uSize;
uniform float uEye;
uniform vec4 uRing;     // radius, screen width, screen height, tilt
uniform vec2 uCentre;
uniform float uShadow;
uniform float uFloor;
uniform vec2 uPile;     // first in this draw, total

out vec2 vAt;
out vec3 vWorld;
out vec3 vNormal;
out float vDrop;
flat out vec4 vScreen;

void main() {
  vec2 size = uRing.yz;
  vec2 pad = vec2(uShadow > 0.5 ? size.y * 0.5 : 3.0);
  vec2 p = aGrid * (size + pad * 2.0);
  vAt = p;

  float around = aScreen.x + p.x / uRing.x;
  vec3 ring = vec3(sin(around) * uRing.x, p.y, cos(around) * uRing.x);
  vec3 out_ = vec3(sin(around), 0.0, cos(around));
  float c = cos(uRing.w);
  float s = sin(uRing.w);
  ring = vec3(ring.x, ring.y * c - ring.z * s, ring.y * s + ring.z * c) + vec3(uCentre, 0.0);
  vNormal = vec3(out_.x, out_.y * c - out_.z * s, out_.y * s + out_.z * c);

  // Zoomed all the way in, a screen lies flat and covers the canvas.
  float cover = max(uSize.x / size.x, uSize.y / size.y) * 1.004;
  vec3 world = mix(ring, vec3(p * cover, 0.0), aScreen.y);
  vNormal = mix(vNormal, vec3(0.0, 0.0, 1.0), aScreen.y);

  vDrop = 0.0;
  if (uShadow > 0.5) {
    vDrop = world.z - uFloor;
    world += vec3(vDrop * 0.10, -vDrop * 0.20, uFloor - world.z);
  }
  vWorld = world;
  vScreen = aScreen;

  // One slice of depth per screen, back to front, so they never cut each other.
  float away = max(uEye - world.z, 1.0);
  float slice = (uPile.x + float(gl_InstanceID) + 1.0 - clamp(away / (uEye * 4.0), 0.0, 1.0)) / uPile.y;
  gl_Position = vec4(world.xy * 2.0 * uEye / uSize, (1.0 - 2.0 * slice) * away, away);
}`;

const fragment = /* glsl */ `#version 300 es
precision highp float;
in vec2 vAt;
in vec3 vWorld;
in vec3 vNormal;
in float vDrop;
flat in vec4 vScreen;

uniform sampler2D uReel;     // every film, 3 × 3
uniform sampler2D uFront;    // the one in front, sharper
uniform sampler2D uPerson;
uniform vec4 uRing;
uniform vec2 uFrontOn;       // tile, strength
uniform vec4 uPersonBox;
uniform float uPersonOn;
uniform vec3 uArms;          // lower edge of his forearms: lowest point, curve, middle
uniform float uDpr;
uniform vec3 uGround;
uniform float uShadow;

out vec4 outColor;

void main() {
  float zoom = vScreen.y;
  vec4 person = vec4(0.0);
  float arms = 0.0;
  float under = 0.0;
  if (uPersonOn > 0.0) {
    vec2 at = (gl_FragCoord.xy / uDpr - uPersonBox.xy) / uPersonBox.zw;
    if (all(greaterThan(at, vec2(0.0))) && all(lessThan(at, vec2(1.0)))) {
      person = texture(uPerson, at);
      // His forearms rest on whatever is in front of him, and shade the top of it.
      float below = (1.0 - at.y - uArms.x + uArms.y * (at.x - uArms.z) * (at.x - uArms.z)) * uPersonBox.w;
      arms = smoothstep(0.8, -0.8, below);
      under = exp(-abs(below) / (uPersonBox.w * 0.017)) * smoothstep(0.01, 0.13, at.x) * smoothstep(0.99, 0.87, at.x);
    }
  }
  float corner = uRing.z * 0.075 * (1.0 - zoom);
  vec2 q = abs(vAt) - uRing.yz * 0.5 + corner;
  float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - corner;

  if (uShadow > 0.5) {
    float soft = uRing.z * 0.12 + vDrop * 0.09;
    float shade = (1.0 - smoothstep(-soft, soft, d)) * 0.34 * (1.0 - person.a) * vScreen.w * (1.0 - smoothstep(0.0, 0.3, zoom));
    outColor = vec4(uGround * 0.12 * shade, shade);
    return;
  }

  float aa = max(fwidth(d), 1e-4);
  float cover = zoom > 0.999 ? 1.0 : 1.0 - smoothstep(-aa, aa * 0.5, d);
  cover *= vScreen.w;
  // All of him is in front of the far screens, only his arms in front of the near ones.
  float front = smoothstep(-6.0, 6.0, vWorld.z);
  float held = 1.0 - smoothstep(0.0, 0.03, zoom);
  person *= mix(1.0 - zoom, arms * held, front);
  if (cover < 0.004 || person.a > 0.985) discard;

  vec2 uv = clamp(vAt / uRing.yz + 0.5, 0.002, 0.998);
  // The far screens are seen from behind; turn their picture round so it reads.
  if (vNormal.z < 0.0) uv.x = 1.0 - uv.x;
  float tile = vScreen.z;
  vec3 colour = texture(uReel, (vec2(mod(tile, 3.0), 2.0 - floor(tile / 3.0)) + uv) / 3.0).rgb;
  if (abs(tile - uFrontOn.x) < 0.5) colour = mix(colour, texture(uFront, uv).rgb, uFrontOn.y);

  // Distance takes on the colour of the room.
  float far = clamp(-vWorld.z / uRing.x, 0.0, 1.0);
  float away = 1.0 - abs(vNormal.z);
  colour = mix(colour, uGround, far * 0.2 * (1.0 - zoom));
  colour *= 1.0 - 0.12 * smoothstep(0.3, 1.0, away) * (1.0 - zoom);
  colour *= 1.0 - 0.46 * under * front * held;
  // A thread of light along the glass edge.
  colour += (1.0 - zoom) * 0.22 * smoothstep(-aa * 3.2, -aa * 1.4, d) * (1.0 - far);

  // His edge is laid over the film right here; anywhere else the room would show through it.
  colour = person.rgb + (1.0 - person.a) * colour;
  // Colour may never exceed coverage: Safari shows the overflow as cyan specks.
  outColor = vec4(min(colour, 1.0) * cover, cover);
}`;

const FLOATS = 4;
const COLUMNS = 28;

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

export class Orbit {
  /** Everything a timeline may animate. */
  readonly scene = {
    /** Which screen is in front. Whole numbers are at rest. */
    spin: 0,
    /** 1 is the resting size; larger throws the screens outwards. */
    spread: 1,
    /** 0: on the ring. 1: the front screen covers the canvas. */
    zoom: 0,
    presence: 1,
    /** Leans with the pointer, -1…1. */
    leanX: 0,
    leanY: 0,
  };
  person: Box | null = null;
  /** Colour of the room, 0…1. */
  ground: [number, number, number] = [1, 1, 1];
  /** Where the middle of the front screen's top edge rests, in css px from the canvas's top left. */
  seat = { x: 0, y: 0 };

  private readonly gl: WebGL2RenderingContext;
  private readonly program: WebGLProgram;
  private readonly at: Record<string, WebGLUniformLocation | null> = {};
  private readonly vao: WebGLVertexArrayObject;
  private readonly instances: WebGLBuffer;
  private readonly data: Float32Array<ArrayBuffer>;
  private reel: FrameWatch | null = null;
  private reelRuns = false;
  private front: FrameWatch | null = null;
  private frontRuns = false;
  private frontTile = -1;
  private frontMix = 0;
  private hasPerson = false;
  private width = 1;
  private height = 1;
  private dpr = 1;
  private readonly unlisten: () => void;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    readonly count: number,
    onLost: () => void,
  ) {
    const gl = canvas.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: true, powerPreference: "high-performance" });
    if (!gl) throw new Error("WebGL2 is not available");
    this.gl = gl;
    this.program = linkProgram(gl, vertex, fragment);
    gl.useProgram(this.program);

    const grid: number[] = [];
    for (let x = 0; x <= COLUMNS; x++) grid.push(x / COLUMNS - 0.5, -0.5, x / COLUMNS - 0.5, 0.5);
    this.vao = gl.createVertexArray()!;
    gl.bindVertexArray(this.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(grid), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    this.data = new Float32Array(count * FLOATS);
    this.instances = gl.createBuffer()!;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.instances);
    gl.bufferData(gl.ARRAY_BUFFER, this.data.byteLength, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 0, 0);
    gl.vertexAttribDivisor(1, 1);

    ["uReel", "uFront", "uPerson"].forEach((name, unit) => {
      createTexture(gl, unit, unit === 2 ? [0, 0, 0, 0] : [43, 26, 126, 255]);
      gl.uniform1i(this.u(name), unit);
    });
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.depthFunc(gl.LEQUAL);

    const lost = (event: Event) => {
      event.preventDefault();
      onLost();
    };
    canvas.addEventListener("webglcontextlost", lost);
    this.unlisten = () => canvas.removeEventListener("webglcontextlost", lost);
  }

  private u(name: string) {
    return (this.at[name] ??= this.gl.getUniformLocation(this.program, name));
  }

  setPoster(image: Picture) {
    if (!this.reelRuns) uploadTexture(this.gl, 0, image);
  }
  setReel(video: HTMLVideoElement) {
    this.reel = new FrameWatch(video);
  }
  /** The sharp film for one screen. It fades in once it is actually running. */
  setFront(video: HTMLVideoElement, tile: number) {
    this.front?.stop();
    this.front = new FrameWatch(video);
    this.frontTile = tile;
    this.frontRuns = false;
    this.frontMix = 0;
  }
  /** His cut-out, and the lower edge of his forearms in it: y = lowest − curve · (x − middle)². */
  setPerson(image: Picture, arms: { lowest: number; curve: number; middle: number }) {
    uploadTexture(this.gl, 2, image);
    this.gl.uniform3f(this.u("uArms"), arms.lowest, arms.curve, arms.middle);
    this.hasPerson = true;
  }

  resize(width: number, height: number, dpr: number) {
    this.width = Math.max(1, width);
    this.height = Math.max(1, height);
    this.dpr = dpr;
    this.canvas.width = Math.round(this.width * dpr);
    this.canvas.height = Math.round(this.height * dpr);
    this.gl.viewport(0, 0, this.canvas.width, this.canvas.height);
  }

  /** The ring's measurements for the current canvas, hung so that the front screen meets the seat. */
  private get ring() {
    const { width: w, height: h, scene, seat } = this;
    const upright = w / h < 1.1;
    const wide = Math.min(w * 0.347, h * 0.555);
    const radius = (upright ? Math.min(w * 0.82, h * 0.44) : wide) * scene.spread;
    const width = upright ? Math.min(w * 0.66, h * 0.34) : wide * 0.79;
    const height = (width * 9) / 16;
    const tilt = (upright ? 0.17 : 0.27) + scene.leanY * 0.05;
    const eye = h * 1.72;
    const cos = Math.cos(tilt);
    const sin = Math.sin(tilt);
    const lens = eye / (eye - radius * cos - (height / 2) * sin);
    return { radius, width, height, tilt, eye, x: (seat.x - w / 2) / lens, y: (h / 2 - seat.y) / lens - (height / 2) * cos + radius * sin };
  }

  /** Signed distance from the front, in screens: 0 is front, ±count/2 is the back. */
  private offset(index: number) {
    const d = (((index - this.scene.spin) % this.count) + this.count) % this.count;
    return d > this.count / 2 ? d - this.count : d;
  }

  /** Where a screen is on the canvas, in css px from its top left. */
  boxOf(index: number): Box & { z: number } {
    const { radius, width, height, tilt, eye, x, y } = this.ring;
    const angle = (this.offset(index) / this.count) * Math.PI * 2 + this.scene.leanX * 0.09;
    let [left, right, top, bottom] = [Infinity, -Infinity, Infinity, -Infinity];
    let depth = 0;
    for (const sx of [-0.5, 0, 0.5])
      for (const sy of [-0.5, 0.5]) {
        const around = angle + (sx * width) / radius;
        const rx = Math.sin(around) * radius;
        const rz = Math.cos(around) * radius;
        const ry = sy * height * Math.cos(tilt) - rz * Math.sin(tilt);
        const z = sy * height * Math.sin(tilt) + rz * Math.cos(tilt);
        const lens = eye / (eye - z);
        const px = this.width / 2 + (rx + x) * lens;
        const py = this.height / 2 - (ry + y) * lens;
        left = Math.min(left, px);
        right = Math.max(right, px);
        top = Math.min(top, py);
        bottom = Math.max(bottom, py);
        depth += z / 6;
      }
    return { x: left, y: top, w: right - left, h: bottom - top, z: depth };
  }

  /** The nearest screen under a point, or -1. */
  hit(x: number, y: number) {
    let found = -1;
    let nearest = -Infinity;
    for (let i = 0; i < this.count; i++) {
      const box = this.boxOf(i);
      if (x < box.x || x > box.x + box.w || y < box.y || y > box.y + box.h || box.z < nearest) continue;
      nearest = box.z;
      found = i;
    }
    return found;
  }

  render(delta: number) {
    const { gl, scene, count, width: w, height: h } = this;
    const { radius, width, height, tilt, eye, x, y } = this.ring;

    if (this.reel?.take()) {
      this.reelRuns = true;
      uploadTexture(gl, 0, this.reel.video);
    }
    if (this.front?.take()) {
      this.frontRuns = true;
      uploadTexture(gl, 1, this.front.video);
    }
    if (this.frontRuns) this.frontMix = Math.min(1, this.frontMix + delta * 3.5);

    const screens = Array.from({ length: count }, (_, i) => {
      const offset = this.offset(i);
      const angle = (offset / count) * Math.PI * 2 + scene.leanX * 0.09 * (1 - scene.zoom);
      const isFront = Math.abs(offset) < 0.5;
      return { z: Math.cos(angle) + (isFront ? scene.zoom * 2 : 0), row: [angle, isFront ? scene.zoom : 0, i, scene.presence * (isFront ? 1 : 1 - scene.zoom)] };
    }).sort((a, b) => a.z - b.z);
    screens.forEach((screen, i) => this.data.set(screen.row, i * FLOATS));

    gl.bindVertexArray(this.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.instances);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.data);
    gl.uniform2f(this.u("uSize"), w, h);
    gl.uniform1f(this.u("uEye"), eye);
    gl.uniform1f(this.u("uDpr"), this.dpr);
    gl.uniform4f(this.u("uRing"), radius, width, height, tilt);
    gl.uniform2f(this.u("uCentre"), x, y);
    gl.uniform2f(this.u("uPile"), 0, count);
    gl.uniform2f(this.u("uFrontOn"), this.frontTile, this.frontMix);
    gl.uniform3f(this.u("uGround"), ...this.ground);
    const box = this.person;
    gl.uniform1f(this.u("uPersonOn"), box && this.hasPerson ? 1 : 0);
    if (box) gl.uniform4f(this.u("uPersonBox"), box.x, h - box.y - box.h, box.w, box.h);

    gl.clearColor(0, 0, 0, 0);
    gl.depthMask(true);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const strip = (COLUMNS + 1) * 2;
    if (scene.zoom < 0.3) {
      gl.disable(gl.DEPTH_TEST);
      gl.uniform1f(this.u("uShadow"), 1);
      gl.uniform1f(this.u("uFloor"), -radius * 1.25);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, strip, count);
    }
    gl.enable(gl.DEPTH_TEST);
    gl.uniform1f(this.u("uShadow"), 0);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, strip, count);
  }

  dispose() {
    this.unlisten();
    this.reel?.stop();
    this.front?.stop();
    this.gl.getExtension("WEBGL_lose_context")?.loseContext();
  }
}
