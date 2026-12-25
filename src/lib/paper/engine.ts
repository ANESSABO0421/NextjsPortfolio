import { createTexture, FrameWatch, linkProgram, uploadTexture, type Picture } from "@/lib/gl";
import { ATLAS, FORM_KINDS } from "@/lib/paper/forms";
import { fragment, vertex } from "@/lib/paper/shaders";

/**
 * A storm of office paper that can lay itself out as a cinema screen.
 *
 * The trick is geometry, not effects: A4 is 1:√2, so forty sheets laid ten
 * across and four down measure 1.768:1, which is 16:9 to within one percent.
 * Turned on their sides, four across and ten down, they make a 9:16 phone.
 *
 * Raw WebGL2, because the whole scene is one bent quad drawn a hundred times.
 */

export const WALL_SHEETS = 40;
export type WallShape = "wide" | "tall";

const FLOATS = 20;
const GRID_X = 10;
const GRID_Y = 14;
/** How far in front of the backdrop's middle the wall of paper stands. */
const WALL_Z = 40;
const BACKDROP_Z = -420;

/** Where the out-of-focus strays hang, as shares of the canvas from its centre. */
const CORNERS = [
  [-0.31, 0.3],
  [0.34, -0.27],
  [0.33, 0.24],
  [-0.1, -0.33],
  [-0.36, -0.06],
];

/** Paper stock: white, canary, pink, sky, mint, and a second white. */
const STOCK = [
  [1, 1, 1],
  [1, 0.906, 0.42],
  [1, 0.84, 0.9],
  [0.7, 0.88, 1],
  [0.74, 0.93, 0.79],
  [1, 1, 1],
].flat();

type Quat = [number, number, number, number];
type Vec3 = [number, number, number];

interface Sheet {
  /** Place on the wall, or -1 for the ones that just blow through. */
  slot: number;
  form: number;
  stock: number;
  // Its orbit in the storm.
  angle: number;
  speed: number;
  radius: number;
  height: number;
  size: number;
  /** Foreground strays hover near a corner of the lens instead of circling. */
  stray: number;
  /** A few small ones float up among the words. */
  high: boolean;
  phase: Vec3;
  rate: Vec3;
  back: number;
  curl: number;
  ripple: number;
  direction: number;
  // When it lands, turns over and gets printed, all 0…1.
  land: number;
  turn: number;
  print: number;
  // What the wind has done to it.
  push: Vec3;
  pace: Vec3;
  twist: number;
  spin: number;
}

const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const inOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

function multiply(a: Quat, b: Quat): Quat {
  return [
    a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
    a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
    a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
    a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2],
  ];
}
const about = (axis: 0 | 1 | 2, angle: number): Quat => {
  const q: Quat = [0, 0, 0, Math.cos(angle / 2)];
  q[axis] = Math.sin(angle / 2);
  return q;
};
function slerp(a: Quat, b: Quat, t: number): Quat {
  let dot = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3];
  const sign = dot < 0 ? -1 : 1;
  dot *= sign;
  let wa = 1 - t;
  let wb = t;
  if (dot < 0.9995) {
    const angle = Math.acos(dot);
    const s = Math.sin(angle);
    wa = Math.sin((1 - t) * angle) / s;
    wb = Math.sin(t * angle) / s;
  }
  wb *= sign;
  const q: Quat = [a[0] * wa + b[0] * wb, a[1] * wa + b[1] * wb, a[2] * wa + b[2] * wb, a[3] * wa + b[3] * wb];
  const l = Math.hypot(...q) || 1;
  return [q[0] / l, q[1] / l, q[2] / l, q[3] / l];
}

function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface PaperOptions {
  count: number;
  shape: WallShape;
  /** The colour of the room, 0…1 rgb. Shadows and shaded paper take on some of it. */
  ground: [number, number, number];
  onLost?: () => void;
}

export class Paper {
  /** Everything a timeline may animate. */
  readonly scene = {
    /** 0: storm. 1: all forty sheets are up on the wall. */
    gather: 0,
    /** 0: paper side. 1: film side. */
    flip: 0,
    /** 0: each sheet keeps its own form. 1: together they spell the sentence. */
    sentence: 0,
    /** 0: blank sheets. 1: every form is printed. */
    printed: 1,
    presence: 1,
  };
  /** The eye of the storm, in css px from the centre of the canvas, y up. */
  centre = { x: 0, y: 0 };

  private readonly gl: WebGL2RenderingContext;
  private readonly program: WebGLProgram;
  private readonly at: Record<string, WebGLUniformLocation | null> = {};
  private readonly vao: WebGLVertexArrayObject;
  private readonly instances: WebGLBuffer;
  private readonly data: Float32Array<ArrayBuffer>;
  private readonly textures: Record<"forms" | "sentence" | "film", WebGLTexture>;
  private readonly sheets: Sheet[];
  private readonly shape: WallShape;
  private readonly indexCount: number;
  private film: FrameWatch | null = null;
  private width = 1;
  private height = 1;
  private time = 114;
  private wind = { x: 0, y: 0, vx: 0, vy: 0, on: 0 };
  private readonly cleanup: () => void;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    options: PaperOptions,
  ) {
    const gl = canvas.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: true, powerPreference: "high-performance" });
    if (!gl) throw new Error("WebGL2 is not available");
    this.gl = gl;
    this.shape = options.shape;
    this.program = linkProgram(gl, vertex, fragment);
    gl.useProgram(this.program);

    // The bendable quad.
    const grid: number[] = [];
    for (let y = 0; y <= GRID_Y; y++) for (let x = 0; x <= GRID_X; x++) grid.push(x / GRID_X - 0.5, y / GRID_Y - 0.5);
    const index: number[] = [];
    for (let y = 0; y < GRID_Y; y++)
      for (let x = 0; x < GRID_X; x++) {
        const a = y * (GRID_X + 1) + x;
        const b = a + GRID_X + 1;
        index.push(a, a + 1, b + 1, a, b + 1, b);
      }
    this.indexCount = index.length;
    this.vao = gl.createVertexArray()!;
    gl.bindVertexArray(this.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(grid), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(index), gl.STATIC_DRAW);

    this.sheets = this.cast(options.count);
    this.data = new Float32Array(this.sheets.length * FLOATS);
    this.instances = gl.createBuffer()!;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.instances);
    gl.bufferData(gl.ARRAY_BUFFER, this.data.byteLength, gl.DYNAMIC_DRAW);
    for (let i = 1; i <= 5; i++) {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribDivisor(i, 1);
    }

    this.textures = {
      forms: this.texture(0, "uForms", [255, 255, 255, 255]),
      sentence: this.texture(1, "uSentence", [255, 255, 255, 255]),
      film: this.texture(2, "uFilm", [43, 26, 126, 255]),
    };

    const tall = options.shape === "tall";
    gl.uniform2f(this.u("uAtlas"), ATLAS.columns, ATLAS.rows);
    // One unit along a sheet is its long edge; see "wall" in the fragment shader.
    gl.uniform2f(this.u("uSlotX"), tall ? 0 : Math.SQRT2 / 10, tall ? Math.SQRT2 / 10 : 0);
    gl.uniform2f(this.u("uSlotY"), tall ? -1 / 4 : 0, tall ? 0 : 1 / 4);
    gl.uniform3fv(this.u("uStock"), STOCK);
    gl.uniform3f(this.u("uGround"), ...options.ground);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.depthFunc(gl.LEQUAL);
    gl.clearColor(0, 0, 0, 0);

    const lost = (event: Event) => {
      event.preventDefault();
      options.onLost?.();
    };
    canvas.addEventListener("webglcontextlost", lost);
    this.cleanup = () => canvas.removeEventListener("webglcontextlost", lost);
  }

  /* ── Setup ───────────────────────────────────────────────────────── */

  private u(name: string) {
    return (this.at[name] ??= this.gl.getUniformLocation(this.program, name));
  }

  private texture(unit: number, name: string, pixel: number[]) {
    const texture = createTexture(this.gl, unit, pixel);
    this.gl.uniform1i(this.u(name), unit);
    return texture;
  }

  setForms(source: HTMLCanvasElement) {
    uploadTexture(this.gl, 0, source, true);
  }
  setSentence(source: HTMLCanvasElement) {
    uploadTexture(this.gl, 1, source, true);
  }
  setPoster(source: Picture) {
    if (!this.film) uploadTexture(this.gl, 2, source);
  }
  setFilm(video: HTMLVideoElement) {
    this.film = new FrameWatch(video);
  }
  /** Gives every sheet its form, its colour, its orbit and its place on the wall. */
  private cast(count: number): Sheet[] {
    const rnd = seeded(20260);
    const tall = this.shape === "tall";
    const cols = tall ? 4 : 10;
    const rows = tall ? 10 : 4;
    // Mostly white, the way an office is.
    const stocks = [0, 1, 0, 5, 3, 0, 2, 0, 4, 0, 5, 1];
    return Array.from({ length: Math.max(count, WALL_SHEETS) }, (_, i) => {
      const slot = i < WALL_SHEETS ? i : -1;
      const col = slot % cols;
      const row = Math.floor(slot / cols);
      const extra = i - WALL_SHEETS;
      return {
        slot,
        form: i % FORM_KINDS.length,
        stock: stocks[(i * 5) % stocks.length],
        angle: i * 2.39996,
        speed: 0.075 + rnd() * 0.075,
        radius: 0.5 + ((i * 0.7548777) % 1) * 0.86,
        height: (((i * 0.5698403) % 1) - 0.5) * 2,
        size: 0.76 + rnd() * 0.46,
        stray: extra >= 0 && extra < 5 ? extra + 1 : 0,
        high: i % 9 === 4,
        phase: [rnd() * 6.28, rnd() * 6.28, rnd() * 6.28] as Vec3,
        rate: [0.28 + rnd() * 0.42, 0.22 + rnd() * 0.36, (rnd() - 0.5) * 0.22] as Vec3,
        back: rnd() > 0.74 ? Math.PI : 0,
        curl: (0.35 + rnd() * 1.15) * (rnd() > 0.5 ? 1 : -1),
        ripple: 0.1 + rnd() * 0.32,
        direction: rnd() * Math.PI,
        land: slot < 0 ? rnd() : clamp((row / rows) * 0.62 + (col / cols) * 0.18 + rnd() * 0.24),
        turn: slot < 0 ? 0 : (col / (cols - 1)) * (tall ? 0.25 : 0.72) + (row / (rows - 1)) * (tall ? 0.75 : 0.28),
        print: slot < 0 ? 0 : (slot + rnd() * 3) / (WALL_SHEETS + 3),
        push: [0, 0, 0] as Vec3,
        pace: [0, 0, 0] as Vec3,
        twist: 0,
        spin: 0,
      };
    });
  }

  resize(width: number, height: number, dpr: number) {
    this.width = Math.max(1, width);
    this.height = Math.max(1, height);

    this.canvas.width = Math.round(this.width * dpr);
    this.canvas.height = Math.round(this.height * dpr);
    this.gl.viewport(0, 0, this.canvas.width, this.canvas.height);
  }

  /* ── Wind ────────────────────────────────────────────────────────── */

  /** The pointer drags air along with it. Position and speed in css px. */
  breeze(x: number, y: number, vx: number, vy: number) {
    this.wind = { x, y, vx: clamp(vx, -2600, 2600), vy: clamp(vy, -2600, 2600), on: 1 };
  }

  /* ── One frame ───────────────────────────────────────────────────── */

  /** How much of the wall the canvas shows, since it is cropped to cover. */
  get visible() {
    const ratio = this.shape === "tall" ? 4 * Math.SQRT2 / 10 : (10 * Math.SQRT1_2) / 4;
    const canvas = this.width / this.height;
    return { x: Math.min(1, canvas / ratio), y: Math.min(1, ratio / canvas) };
  }

  render(delta: number) {
    const { gl, scene, sheets, width: w, height: h } = this;
    const dt = Math.min(delta, 1 / 24);
    this.time += dt;
    const { time } = this;
    const eye = h * 1.72;
    const tall = this.shape === "tall";
    const cols = tall ? 4 : 10;
    const rows = tall ? 10 : 4;
    // Big enough to cover the canvas, like object-fit: cover.
    const wallScale = (eye - WALL_Z) / eye;
    const long = (tall ? Math.max(w / 4, (h * Math.SQRT2) / 10) : Math.max(h / 4, (w * Math.SQRT2) / 10)) * wallScale;
    const short = long * Math.SQRT1_2;
    const wallW = cols * (tall ? long : short);
    const wallH = rows * (tall ? short : long);
    const loose = clamp(Math.min(w * 0.42, h * 0.215), 112, 240);
    const sweep = Math.min(w, h * 1.25) * 0.5;
    const gather = clamp(scene.gather);
    const flip = clamp(scene.flip);
    const wind = this.wind;
    const calm = Math.exp(-dt * 7);

    interface Posed { z: number; still: boolean; row: number[] }
    const posed: Posed[] = [];

    for (const s of sheets) {
      /* In the storm: a tilted ring, low in front and high behind. */
      const a = s.angle + time * s.speed;
      const sin = Math.sin(a);
      let x: number;
      let y: number;
      let z: number;
      let size = loose * s.size;
      if (s.stray) {
        const [cx, cy] = CORNERS[s.stray - 1];
        x = cx * w + Math.sin(time * 0.21 + s.phase[0]) * w * 0.05;
        y = cy * h + Math.sin(time * 0.27 + s.phase[1]) * h * 0.06;
        z = eye * 0.44;
        size *= 0.86;
      } else {
        x = this.centre.x + Math.cos(a) * s.radius * w * 0.5;
        z = sin * s.radius * sweep;
        y = this.centre.y + s.height * h * 0.36 - sin * h * 0.13 + Math.sin(time * 0.55 + s.phase[0]) * 16;
        if (s.high && z < 0) {
          y += h * 0.34 * -sin;
          size *= 0.8;
        }
      }
      let q = multiply(
        about(2, s.phase[2] + time * s.rate[2]),
        multiply(about(1, s.back + Math.sin(time * s.rate[1] + s.phase[1]) * 0.95), about(0, Math.sin(time * s.rate[0] + s.phase[0]) * 0.8)),
      );

      /* On its way to the wall. */
      const landing = inOut(clamp((gather * 1.0001 - s.land * 0.6) / 0.4));
      const free = 1 - landing;

      const lens = eye / Math.max(eye - z, 1);

      /* Wind: push it, let it spring back. */
      const sx = x * lens;
      const sy = y * lens;
      if (wind.on > 0.01) {
        const dx = sx - (wind.x - w / 2);
        const dy = sy - (h / 2 - wind.y);
        const near = Math.exp(-(dx * dx + dy * dy) / (2 * 190 * 190)) * wind.on * free;
        const speed = Math.hypot(wind.vx, wind.vy);
        s.pace[0] += wind.vx * near * dt * 5.5;
        s.pace[1] -= wind.vy * near * dt * 5.5;
        s.pace[2] += speed * near * dt * 2.4 * (s.phase[1] > 3.14 ? 1 : -0.6);
        s.spin += (dx * -wind.vy - dy * wind.vx) * near * dt * 0.00012;
      }
      const drag = Math.exp(-dt * 1.9);
      for (let k = 0; k < 3; k++) {
        s.pace[k] = (s.pace[k] - s.push[k] * 7.5 * dt) * drag;
        s.push[k] += s.pace[k] * dt;
      }
      s.spin = (s.spin - s.twist * 5 * dt) * drag;
      s.twist += s.spin * dt;
      x += s.push[0] * free;
      y += s.push[1] * free;
      z = Math.min(z + s.push[2] * free, eye * 0.72);
      if (s.twist) q = multiply(about(1, s.twist * free), q);

      let curl = s.curl * (1 + Math.sin(time * 0.7 + s.phase[1]) * 0.35 + clamp(Math.abs(s.spin) * 0.08, 0, 0.6));
      let ripple = s.ripple * (0.7 + 0.5 * Math.sin(time * 1.1 + s.phase[2]));
      let film = 0;
      let still = false;
      let u = 0.5;
      let v = 0.5;

      if (s.slot >= 0) {
        const col = s.slot % cols;
        const row = Math.floor(s.slot / cols);
        u = (col + 0.5) / cols;
        v = 1 - (row + 0.5) / rows;
        const turning = clamp((flip - s.turn * 0.62) / 0.38);
        const angle = Math.PI * inOut(turning);
        const lifted = Math.sin(angle);
        // A hair of space between sheets, closed once they are one screen.
        const tight = 0.982 + 0.024 * smooth(0.9, 1, turning);
        const wallQ = multiply(about(2, tall ? Math.PI / 2 : 0), about(1, angle));
        if (landing > 0) {
          const lift = Math.sin(landing * Math.PI) * h * 0.24;
          x += ((u - 0.5) * wallW - x) * landing;
          y += ((v - 0.5) * wallH - y) * landing;
          z += (WALL_Z - z) * landing + lift + lifted * short * 0.62;
          size += (long * tight - size) * landing;
          q = slerp(q, wallQ, smooth(0, 0.94, landing));
          curl = curl * free + lifted * 0.7;
          ripple *= free;
          film = landing > 0.985 && turning > 0 ? 1 : 0;
          still = landing > 0.997 && (turning <= 0 || turning >= 1);
        }
      } else if (gather > 0) {
        // The rest are blown clean out of the picture.
        const away = Math.pow(clamp(gather * 1.5 - s.land * 0.4), 2);
        const d = Math.hypot(x, y) || 1;
        x += (x / d) * away * w * 1.3;
        y += (y / d) * away * h * 1.1 + away * h * 0.4;
        z += away * eye * 0.25;
      }

      const zoom = eye / Math.max(eye - z, 1);
      const soft = z > 0 ? (zoom - 1) * 0.052 : (1 - zoom) * 0.03;
      const printed = s.slot < 0 ? 1 : clamp((scene.printed - s.print * 0.8) / 0.2);
      posed.push({
        z,
        still,
        row: [x, y, z, size, ...q, curl, ripple, s.phase[0] + time * 0.8, s.direction, u, v, s.form, s.stock, smooth(0.12, 0.5, landing) * scene.sentence, film, soft * free, printed],
      });
    }
    wind.on *= calm;
    wind.vx *= calm;
    wind.vy *= calm;

    // Sheets already on the wall first, then the loose ones from back to front.
    posed.sort((a, b) => (a.still === b.still ? a.z - b.z : a.still ? -1 : 1));
    posed.forEach((p, i) => this.data.set(p.row, i * FLOATS));
    const settled = posed.findIndex((p) => !p.still);
    const resting = settled < 0 ? posed.length : settled;

    if (flip > 0 && this.film?.take()) uploadTexture(gl, 2, this.film.video);

    gl.bindVertexArray(this.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.instances);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.data);
    gl.uniform2f(this.u("uSize"), w, h);
    gl.uniform1f(this.u("uEye"), eye);
    gl.uniform1f(this.u("uPresence"), scene.presence);

    gl.depthMask(true);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    if (scene.presence <= 0) return;

    // 1. Shadows on the backdrop.  2. Sheets on the wall.
    // 3. Shadows of the loose sheets on those.  4. The loose sheets.
    this.drawShadows(0, posed.length, BACKDROP_Z, 0.34 * (1 - gather));
    this.drawSheets(0, resting);
    this.drawShadows(resting, posed.length, WALL_Z - 2, 0.3 * smooth(0.02, 0.3, gather));
    this.drawSheets(resting, posed.length);
  }

  private range(from: number, to: number) {
    const { gl } = this;
    gl.uniform2f(this.u("uPile"), from, this.sheets.length);
    for (let i = 0; i < 5; i++) gl.vertexAttribPointer(i + 1, 4, gl.FLOAT, false, FLOATS * 4, (from * FLOATS + i * 4) * 4);
    gl.drawElementsInstanced(gl.TRIANGLES, this.indexCount, gl.UNSIGNED_SHORT, 0, to - from);
  }

  private drawShadows(from: number, to: number, z: number, strength: number) {
    if (to <= from || strength <= 0.003) return;
    const { gl } = this;
    gl.disable(gl.DEPTH_TEST);
    gl.depthMask(false);
    gl.uniform1f(this.u("uShadow"), 1);
    gl.uniform4f(this.u("uFloor"), z, 0.2, -0.3, strength);
    this.range(from, to);
  }

  private drawSheets(from: number, to: number) {
    if (to <= from) return;
    const { gl } = this;
    gl.enable(gl.DEPTH_TEST);
    gl.depthMask(true);
    gl.uniform1f(this.u("uShadow"), 0);
    this.range(from, to);
  }

  dispose() {
    this.cleanup();
    this.film?.stop();
    const { gl } = this;
    Object.values(this.textures).forEach((texture) => gl.deleteTexture(texture));
    gl.deleteBuffer(this.instances);
    gl.deleteVertexArray(this.vao);
    gl.deleteProgram(this.program);
    gl.getExtension("WEBGL_lose_context")?.loseContext();
  }
}
