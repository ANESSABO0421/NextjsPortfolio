import * as THREE from "three";

/**
 * One particle system that lives behind the whole home page. Each section asks
 * for a "shape" (the name, a galaxy, a project screenshot, a commit graph …) and the
 * particles spring from wherever they are into it. The pointer pushes them
 * aside. World units are CSS pixels on the z = 0 plane, so text and images can
 * be lined up with the HTML above them.
 */

export interface FieldOptions {
  host: HTMLElement;
  count: number;
  reduce: boolean;
  small: boolean;
  displayFont: string;
  monoFont: string;
  /** Project id → screenshot url, for the mosaics. */
  covers: Record<string, string>;
  /** Project id → title, used when a project has no screenshot. */
  titles: Record<string, string>;
  /** Tool symbol → 24×24 SVG path and brand colour, for the toolkit logos. */
  logos: Record<string, { path: string; color: string }>;
  /** A cut-out photo (transparent background) the hero draws in dots. */
  portrait: string;
}

export interface Field {
  setShape: (key: string) => void;
  kick: (dy: number) => void;
  dispose: () => void;
}

interface Shape {
  pos: Float32Array;
  col: Float32Array;
  rx: number;
  ry: number;
  spinX: number;
  spinY: number;
  intensity: number;
  breathe: number;
  /** Grid pitch in px when the shape is a screenshot mosaic, else 0. */
  cell: number;
}

const WHITE = new THREE.Color("#EBDBB2");
const ACCENT = new THREE.Color("#B8BB26");

const vertexShader = /* glsl */ `
  attribute float aSize;
  attribute vec3 aColor;
  uniform float uSize;
  uniform float uDpr;
  uniform float uCamZ;
  uniform float uCell;
  uniform float uMosaic;
  varying vec3 vColor;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mv;
    float s = mix(uSize * aSize, uCell, uMosaic);
    gl_PointSize = s * uDpr * (uCamZ / -mv.z);
    vColor = aColor;
  }
`;

const fragmentShader = /* glsl */ `
  uniform float uIntensity;
  uniform float uMosaic;
  varying vec3 vColor;
  void main() {
    vec2 c = gl_PointCoord - 0.5;
    float d = length(c);
    if (d > 0.5) discard;
    // Soft glowing dots normally; crisp LED dots while showing a screenshot.
    float a = mix(smoothstep(0.5, 0.05, d), 1.0 - smoothstep(0.36, 0.5, d), uMosaic);
    gl_FragColor = vec4(vColor * uIntensity, a * uIntensity);
  }
`;

const TAU = Math.PI * 2;
const wrap = (a: number) => a - TAU * Math.round(a / TAU);
const nearest = (target: number, from: number) => target + TAU * Math.round((from - target) / TAU);
const randn = () => (Math.random() + Math.random() + Math.random() - 1.5) / 1.5;
type Frame = CanvasImageSource & { naturalWidth: number; naturalHeight: number };

/** An image, or for a video a frame a third of the way in. */
async function loadFrame(src: string): Promise<Frame> {
  if (!/\.(mp4|webm|mov)$/i.test(src)) {
    const img = new Image();
    img.decoding = "async";
    img.src = src;
    await img.decode();
    return img;
  }
  const v = document.createElement("video");
  v.muted = true;
  v.playsInline = true;
  v.preload = "auto";
  v.src = src;
  await new Promise<void>((ok, fail) => {
    v.onloadedmetadata = () => {
      v.currentTime = Math.min(v.duration * 0.33, v.duration - 0.1);
    };
    v.onseeked = () => ok();
    v.onerror = () => fail(new Error(`video ${src}`));
  });
  return Object.assign(v, { naturalWidth: v.videoWidth, naturalHeight: v.videoHeight });
}

const luma = (d: Uint8ClampedArray, c: number) =>
  (0.299 * d[c * 4] + 0.587 * d[c * 4 + 1] + 0.114 * d[c * 4 + 2]) / 255;

export function createField(o: FieldOptions): Field {
  const N = o.count;
  const renderer = new THREE.WebGLRenderer({ antialias: false, alpha: true, powerPreference: "high-performance" });
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  renderer.setPixelRatio(dpr);
  renderer.setClearColor(0x000000, 0);
  o.host.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const FOV = 35;
  const fovT = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
  const camera = new THREE.PerspectiveCamera(FOV, 1, 1, 10000);

  const pos = new Float32Array(N * 3);
  const col = new Float32Array(N * 3);
  const vel = new Float32Array(N * 3);
  const tpos = new Float32Array(N * 3);
  const tcol = new Float32Array(N * 3);
  const sizes = new Float32Array(N);
  const springs = new Float32Array(N);
  const phases = new Float32Array(N);
  const accent = new Uint8Array(N);
  for (let i = 0; i < N; i++) {
    sizes[i] = 0.55 + Math.random() ** 2 * 1.35;
    springs[i] = 0.014 + Math.random() * 0.036;
    phases[i] = Math.random() * TAU;
    accent[i] = Math.random() < 0.14 ? 1 : 0;
  }

  const geometry = new THREE.BufferGeometry();
  const posAttr = new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage);
  const colAttr = new THREE.BufferAttribute(col, 3).setUsage(THREE.DynamicDrawUsage);
  geometry.setAttribute("position", posAttr);
  geometry.setAttribute("aColor", colAttr);
  geometry.setAttribute("aSize", new THREE.BufferAttribute(sizes, 1));
  const material = new THREE.ShaderMaterial({
    uniforms: {
      uSize: { value: o.small ? 2.2 : 2.7 },
      uDpr: { value: dpr },
      uCamZ: { value: 1000 },
      uIntensity: { value: 0 },
      uCell: { value: 4 },
      uMosaic: { value: 0 },
    },
    vertexShader,
    fragmentShader,
    transparent: true,
    depthWrite: false,
    depthTest: false,
    blending: THREE.AdditiveBlending,
  });
  const points = new THREE.Points(geometry, material);
  points.frustumCulled = false;
  scene.add(points);

  let W = 1;
  let H = 1;

  // ── Shape builders ─────────────────────────────────────────────────
  const palette = (out: Float32Array, dim = 1) => {
    for (let i = 0; i < N; i++) {
      const c = accent[i] ? ACCENT : WHITE;
      out[i * 3] = c.r * dim;
      out[i * 3 + 1] = c.g * dim;
      out[i * 3 + 2] = c.b * dim;
    }
    return out;
  };

  const base = (p: Partial<Shape>): Shape => ({
    pos: new Float32Array(N * 3),
    col: palette(new Float32Array(N * 3)),
    rx: 0,
    ry: 0,
    spinX: 0,
    spinY: 0,
    intensity: 1,
    breathe: 1.4,
    cell: 0,
    ...p,
  });

  function text(lines: string[], font: string, weight: number, maxW: number, maxH: number, cx: number, cy: number): Float32Array {
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
    const px = 220;
    const fontSpec = `${weight} ${px}px ${font}`;
    ctx.font = fontSpec;
    const lh = px * 0.92;
    const widths = lines.map((l) => ctx.measureText(l).width);
    const tw = Math.max(...widths);
    const th = lh * lines.length;
    canvas.width = Math.ceil(tw + 40);
    canvas.height = Math.ceil(th + 40);
    ctx.font = fontSpec;
    ctx.fillStyle = "#fff";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    lines.forEach((l, i) => ctx.fillText(l, canvas.width / 2, 20 + lh * (i + 0.5)));
    const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    const pts: number[] = [];
    for (let y = 0; y < canvas.height; y += 2) {
      for (let x = 0; x < canvas.width; x += 2) {
        if (data[(y * canvas.width + x) * 4 + 3] > 140) pts.push(x, y);
      }
    }
    const scale = Math.min(maxW / tw, maxH / th);
    const out = new Float32Array(N * 3);
    const count = pts.length / 2 || 1;
    for (let i = 0; i < N; i++) {
      const j = Math.floor(Math.random() * count) * 2;
      const x = (pts[j] ?? 0) + Math.random() * 2;
      const y = (pts[j + 1] ?? 0) + Math.random() * 2;
      out[i * 3] = cx + (x - canvas.width / 2) * scale;
      out[i * 3 + 1] = cy - (y - canvas.height / 2) * scale;
      out[i * 3 + 2] = randn() * 14;
    }
    return out;
  }

  /** A brand mark: the SVG path filled on a canvas, then sampled like text. */
  function logo(path: string, color: string, size: number, cx: number, cy: number): Shape {
    const R = 480;
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = R;
    const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
    ctx.scale(R / 24, R / 24);
    ctx.fillStyle = "#fff";
    ctx.fill(new Path2D(path));
    const data = ctx.getImageData(0, 0, R, R).data;
    const pts: number[] = [];
    for (let y = 0; y < R; y += 2) {
      for (let x = 0; x < R; x += 2) {
        if (data[(y * R + x) * 4 + 3] > 140) pts.push(x, y);
      }
    }
    const s = base({ intensity: 0.9, breathe: 0.8, ry: 0 });
    const brand = new THREE.Color(color);
    const count = pts.length / 2 || 1;
    const k = size / R;
    for (let i = 0; i < N; i++) {
      const j = Math.floor(Math.random() * count) * 2;
      s.pos[i * 3] = cx + ((pts[j] ?? 0) + Math.random() * 2 - R / 2) * k;
      s.pos[i * 3 + 1] = cy - ((pts[j + 1] ?? 0) + Math.random() * 2 - R / 2) * k;
      s.pos[i * 3 + 2] = randn() * 10;
      // Mostly brand colour, with white sparks so it still glows like the rest.
      const c = Math.random() < 0.12 ? WHITE : brand;
      s.col[i * 3] = c.r;
      s.col[i * 3 + 1] = c.g;
      s.col[i * 3 + 2] = c.b;
    }
    return s;
  }

  /**
   * The hero: the photo as a halftone. Dots crowd into the lit parts of the
   * face and thin out in shadow, so it reads like a print, not a screenshot.
   */
  async function portrait(src: string): Promise<Shape> {
    const img = await loadFrame(src);
    // Head and shoulders only: the top 62 % of the cut-out.
    const crop = 0.62;
    const sw = img.naturalWidth;
    const sh = img.naturalHeight * crop;
    const G = 260;
    const gw = Math.round((G * sw) / sh);
    const canvas = document.createElement("canvas");
    canvas.width = gw;
    canvas.height = G;
    const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
    ctx.drawImage(img, 0, 0, sw, sh, 0, 0, gw, G);
    const d = ctx.getImageData(0, 0, gw, G).data;
    const cells: number[] = [];
    const weights: number[] = [];
    let total = 0;
    for (let y = 0; y < G; y++) {
      for (let x = 0; x < gw; x++) {
        const k = (y * gw + x) * 4;
        if (d[k + 3] < 120) continue;
        const l = (0.299 * d[k] + 0.587 * d[k + 1] + 0.114 * d[k + 2]) / 255;
        // Lift the dark sweater a little so the silhouette still holds.
        const w = 0.04 + Math.pow(l, 1.7);
        cells.push(x, y, l);
        total += w;
        weights.push(total);
      }
    }
    // Below 1024px the hero text stacks underneath, so the portrait sits centred in the top half.
    const narrow = W < 1024;
    const h = narrow ? Math.min(H * 0.44, W * 0.95) : H * 0.94;
    const scale = h / G;
    const cx = narrow ? 0 : W * 0.24;
    const cy = narrow ? H * 0.2 : -H * 0.03;
    const s = base({ intensity: 1, breathe: 0.6 });
    const pick = (r: number) => {
      let lo = 0;
      let hi = weights.length - 1;
      while (lo < hi) {
        const m = (lo + hi) >> 1;
        if (weights[m] < r) lo = m + 1;
        else hi = m;
      }
      return lo;
    };
    for (let i = 0; i < N; i++) {
      const j = pick(Math.random() * total) * 3;
      const x = cells[j] + Math.random();
      const y = cells[j + 1] + Math.random();
      const l = cells[j + 2];
      s.pos[i * 3] = cx + (x - gw / 2) * scale;
      s.pos[i * 3 + 1] = cy - (y - G / 2) * scale;
      s.pos[i * 3 + 2] = randn() * 6;
      const c = Math.random() < 0.08 ? ACCENT : WHITE;
      const b = 0.3 + 0.9 * Math.pow(l, 0.75);
      s.col[i * 3] = c.r * b;
      s.col[i * 3 + 1] = c.g * b;
      s.col[i * 3 + 2] = c.b * b;
    }
    return s;
  }

  function dust(): Shape {
    const s = base({ intensity: 0.35, breathe: 8 });
    for (let i = 0; i < N; i++) {
      s.pos[i * 3] = (Math.random() - 0.5) * W * 1.5;
      s.pos[i * 3 + 1] = (Math.random() - 0.5) * H * 1.5;
      s.pos[i * 3 + 2] = (Math.random() - 0.5) * 900;
    }
    return s;
  }

  function galaxy(): Shape {
    const s = base({ rx: 1.12, spinY: 0.07, intensity: 0.6, breathe: 4 });
    const R = Math.max(W, H) * (o.small ? 0.62 : 0.44);
    for (let i = 0; i < N; i++) {
      const arm = i % 3;
      const r = Math.pow(Math.random(), 0.65) * R;
      const t = r / R;
      const a = t * 4.2 + (arm * TAU) / 3 + randn() * 0.42 * (1 - t * 0.4);
      s.pos[i * 3] = Math.cos(a) * r;
      s.pos[i * 3 + 1] = randn() * 26 * (1 - t * 0.8);
      s.pos[i * 3 + 2] = Math.sin(a) * r;
      const c = WHITE.clone().lerp(ACCENT, Math.max(0, 1 - t * 2.4));
      s.col[i * 3] = c.r;
      s.col[i * 3 + 1] = c.g;
      s.col[i * 3 + 2] = c.b;
    }
    return s;
  }

  /**
   * The experience section: a git commit graph, like `git log --graph`. A
   * main line runs across with commit dots; feature branches curve off and
   * merge back in.
   */
  function gitGraph(): Shape {
    const s = base({ intensity: o.small ? 0.4 : 0.6, breathe: 0.8 });
    const span = W * 1.1;
    const lane = Math.min(H * 0.11, 90);
    const y0 = o.small ? H * 0.05 : H * 0.12;
    const AQUA = new THREE.Color("#8EC07C");
    const AMBER = new THREE.Color("#FABD2F");
    const MAIN = WHITE;
    // Branches as [start, end] along the span (0..1), lane offset, colour.
    const branches: [number, number, number, THREE.Color][] = [
      [0.06, 0.3, 1, ACCENT],
      [0.22, 0.52, -1, AQUA],
      [0.44, 0.74, 1, AMBER],
      [0.66, 0.92, -1, ACCENT],
      [0.8, 1.02, 2, AQUA],
    ];
    const ease = (t: number) => t * t * (3 - 2 * t);
    // A point on branch b at parameter t (0..1): rises from main, runs, drops back.
    const onBranch = (br: (typeof branches)[number], t: number) => {
      const [u0, u1, l] = br;
      const x = (u0 + (u1 - u0) * t - 0.5) * span;
      const lift = t < 0.18 ? ease(t / 0.18) : t > 0.82 ? ease((1 - t) / 0.18) : 1;
      return [x, y0 + l * lane * lift];
    };
    const nodes: [number, number, THREE.Color][] = [];
    for (let k = 0; k <= 22; k++) nodes.push([(k / 22 - 0.5) * span, y0, MAIN]);
    for (const br of branches) for (const t of [0.3, 0.5, 0.7]) {
      const [x, y] = onBranch(br, t);
      nodes.push([x, y, br[3]]);
    }
    const put = (i: number, x: number, y: number, c: THREE.Color, dim: number) => {
      s.pos[i * 3] = x;
      s.pos[i * 3 + 1] = y;
      s.pos[i * 3 + 2] = randn() * 4;
      s.col[i * 3] = c.r * dim;
      s.col[i * 3 + 1] = c.g * dim;
      s.col[i * 3 + 2] = c.b * dim;
    };
    for (let i = 0; i < N; i++) {
      const r = Math.random();
      if (r < 0.3) {
        // Commit dots: little rings.
        const [x, y, c] = nodes[i % nodes.length];
        const a = Math.random() * TAU;
        const rad = 7 + randn() * 1.2;
        put(i, x + Math.cos(a) * rad, y + Math.sin(a) * rad, c, 1);
      } else if (r < 0.55) {
        // The main line.
        put(i, (Math.random() - 0.5) * span, y0 + randn() * 1.2, MAIN, 0.7);
      } else if (r < 0.85) {
        const br = branches[i % branches.length];
        const [x, y] = onBranch(br, Math.random());
        put(i, x + randn() * 1.2, y + randn() * 1.2, br[3], 0.85);
      } else {
        // Faint dust so the field never looks empty.
        put(i, (Math.random() - 0.5) * W * 1.4, (Math.random() - 0.5) * H * 1.3, MAIN, 0.18);
      }
    }
    return s;
  }

  async function mosaic(src: string, cx: number, cy: number, w: number, h: number): Promise<Shape> {
    const img = await loadFrame(src);
    const aspect = w / h;
    const cols = Math.round(Math.sqrt(N * aspect));
    const rows = Math.floor(N / cols);
    const canvas = document.createElement("canvas");
    canvas.width = cols;
    canvas.height = rows;
    const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
    // Cover-crop anchored to the top, the same as the <img> laid over it.
    const ia = img.naturalWidth / img.naturalHeight;
    let sw = img.naturalWidth;
    let sh = img.naturalHeight;
    let sx = 0;
    if (ia > aspect) {
      sw = sh * aspect;
      sx = (img.naturalWidth - sw) / 2;
    } else {
      sh = sw / aspect;
    }
    ctx.drawImage(img, sx, 0, sw, sh, 0, 0, cols, rows);
    const data = ctx.getImageData(0, 0, cols, rows).data;
    const cells = cols * rows;
    const cw = w / cols;
    const s = base({ intensity: 0.95, breathe: 0, cell: cw * 0.8 });
    // Light-mode screenshots would light every dot and read as a grey slab, so
    // flip their lightness (keeping hue) and they glow like a dark UI instead.
    let mean = 0;
    for (let c = 0; c < cells; c++) mean += luma(data, c);
    const invert = mean / cells > 0.5;
    for (let i = 0; i < N; i++) {
      const cell = i < cells ? i : Math.floor(Math.random() * cells);
      const x = cell % cols;
      const y = Math.floor(cell / cols);
      s.pos[i * 3] = cx + ((x + 0.5) / cols - 0.5) * w;
      s.pos[i * 3 + 1] = cy - ((y + 0.5) / rows - 0.5) * h;
      s.pos[i * 3 + 2] = 0;
      const shift = invert ? 1 - 2 * luma(data, cell) : 0;
      for (let k = 0; k < 3; k++) {
        const v = data[cell * 4 + k] / 255 + shift;
        s.col[i * 3 + k] = Math.min(1, Math.max(0, v)) * 0.88;
      }
    }
    return s;
  }

  async function build(key: string): Promise<Shape | null> {
    const small = o.small;
    switch (key) {
      case "dust":
        return dust();
      case "name":
        return portrait(o.portrait);
      case "galaxy":
        return galaxy();
      case "git":
        return gitGraph();
      case "code":
        return base({
          pos: text(["</>"], o.monoFont, 500, W < 1024 ? W * 0.6 : W * 0.32, H * (W < 1024 ? 0.24 : 0.42), W < 1024 ? 0 : W * 0.24, W < 1024 ? H * 0.24 : 0),
          intensity: 0.75,
        });
      case "hello":
        return base({ pos: text(["HELLO"], o.displayFont, 800, W * (small ? 0.8 : 0.72), H * (small ? 0.12 : 0.26), 0, H * (small ? 0.22 : 0.16)) });
    }
    if (key.startsWith("logo:")) {
      const l = o.logos[key.slice(5)];
      if (!l) return null;
      // Below 1024px the editor is full width, so the logo floats in the space above it.
      const narrow = W < 1024;
      const size = narrow ? Math.min(W * 0.5, H * 0.26) : Math.min(W * 0.3, H * 0.56);
      return logo(l.path, l.color, size, narrow ? 0 : W * 0.24, narrow ? H * 0.24 : 0);
    }
    if (key.startsWith("project:")) {
      const id = key.slice(8);
      // Lines up with .w-shot in home.css: left 48%, width 44%, vertically centred, 16:10.
      const w = W * 0.44;
      const h = w / 1.6;
      const cx = W * 0.2;
      const src = o.covers[id];
      if (src) {
        try {
          return await mosaic(src, cx, 0, w, h);
        } catch {
          // Falls through to the title.
        }
      }
      return base({ pos: text([o.titles[id] ?? id], o.displayFont, 800, w, h * 0.5, cx, 0) });
    }
    return null;
  }

  // ── State ──────────────────────────────────────────────────────────
  const cache = new Map<string, Shape>();
  let current: Shape | null = null;
  let requested = "";
  let rx = 0;
  let ry = 0;
  let trx = 0;
  let tryy = 0;
  let colorsMoving = true;
  let intensity = 0;
  let mosaicMix = 0;
  let kick = 0;

  async function apply(key: string, burst: boolean) {
    requested = key;
    let s = cache.get(key);
    if (!s) {
      const built = await build(key);
      if (!built) return;
      cache.set(key, built);
      s = built;
    }
    if (requested !== key) return;
    current = s;
    tpos.set(s.pos);
    tcol.set(s.col);
    colorsMoving = true;
    rx = wrap(rx);
    ry = wrap(ry);
    trx = nearest(s.rx, rx);
    tryy = nearest(s.ry, ry);
    if (o.reduce) {
      pos.set(tpos);
      col.set(tcol);
      rx = trx;
      ry = tryy;
      intensity = s.intensity;
      return;
    }
    if (burst) {
      for (let i = 0; i < N * 3; i++) vel[i] += randn() * 7;
    }
  }

  function resize() {
    W = Math.max(1, o.host.clientWidth);
    H = Math.max(1, o.host.clientHeight);
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    camera.position.z = H / 2 / fovT;
    camera.far = camera.position.z * 4;
    camera.updateProjectionMatrix();
    material.uniforms.uCamZ.value = camera.position.z;
    cache.clear();
    if (requested) void apply(requested, false);
  }

  // Start scattered far out, invisible; the intro pulls them in.
  resize();
  for (let i = 0; i < N; i++) {
    const a = Math.random() * TAU;
    const b = Math.acos(2 * Math.random() - 1);
    const r = Math.max(W, H) * (0.8 + Math.random());
    pos[i * 3] = r * Math.sin(b) * Math.cos(a);
    pos[i * 3 + 1] = r * Math.sin(b) * Math.sin(a);
    pos[i * 3 + 2] = r * Math.cos(b) * 0.5;
  }
  palette(col);
  void apply("dust", false);

  let resizeTimer = 0;
  const ro = new ResizeObserver(() => {
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(resize, 180);
  });
  ro.observe(o.host);

  // ── Pointer ────────────────────────────────────────────────────────
  const mouse = { x: 0, y: 0, active: false };
  const onMove = (e: PointerEvent) => {
    mouse.x = e.clientX - W / 2;
    mouse.y = H / 2 - e.clientY;
    mouse.active = true;
  };
  const onLeave = () => {
    mouse.active = false;
  };
  window.addEventListener("pointermove", onMove, { passive: true });
  document.addEventListener("pointerleave", onLeave);
  window.addEventListener("blur", onLeave);

  // ── Loop ───────────────────────────────────────────────────────────
  let raf = 0;
  let last = performance.now();
  let t = 0;
  const frame = (now: number) => {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    t += dt;
    const s = current;
    if (s) {
      if (!o.reduce) {
        trx += s.spinX * dt;
        tryy += s.spinY * dt;
        rx += (trx - rx) * 0.04;
        ry += (tryy - ry) * 0.04;
      }
      points.rotation.set(rx, ry, 0);
      points.updateMatrixWorld();
      const e = points.matrixWorld.elements;
      const R = Math.min(170, Math.max(90, W * 0.09));
      const R2 = R * R;
      const br = s.breathe;
      const k0 = kick;
      kick *= 0.86;

      if (!o.reduce) {
        for (let i = 0; i < N; i++) {
          const i3 = i * 3;
          let tx = tpos[i3];
          let ty = tpos[i3 + 1];
          const tz = tpos[i3 + 2];
          if (br) {
            const ph = phases[i];
            tx += Math.sin(t * 0.7 + ph) * br;
            ty += Math.cos(t * 0.9 + ph * 1.3) * br;
          }
          const k = springs[i];
          let vx = (vel[i3] + (tx - pos[i3]) * k) * 0.875;
          let vy = (vel[i3 + 1] + (ty - pos[i3 + 1]) * k) * 0.875 + k0 * 0.05;
          let vz = (vel[i3 + 2] + (tz - pos[i3 + 2]) * k) * 0.875;
          if (mouse.active) {
            const px = pos[i3];
            const py = pos[i3 + 1];
            const pz = pos[i3 + 2];
            const dx = e[0] * px + e[4] * py + e[8] * pz - mouse.x;
            const dy = e[1] * px + e[5] * py + e[9] * pz - mouse.y;
            const d2 = dx * dx + dy * dy;
            if (d2 < R2) {
              const d = Math.sqrt(d2) + 0.001;
              const f = (1 - d / R) * 5.5;
              const fx = (dx / d) * f;
              const fy = (dy / d) * f;
              vx += e[0] * fx + e[1] * fy;
              vy += e[4] * fx + e[5] * fy;
              vz += e[8] * fx + e[9] * fy;
            }
          }
          vel[i3] = vx;
          vel[i3 + 1] = vy;
          vel[i3 + 2] = vz;
          pos[i3] += vx;
          pos[i3 + 1] += vy;
          pos[i3 + 2] += vz;
        }
        posAttr.needsUpdate = true;

        if (colorsMoving) {
          let diff = 0;
          for (let i = 0; i < N * 3; i++) {
            const d = tcol[i] - col[i];
            col[i] += d * 0.06;
            diff = Math.max(diff, Math.abs(d));
          }
          colAttr.needsUpdate = true;
          colorsMoving = diff > 0.003;
        }
        intensity += (s.intensity - intensity) * 0.04;
        mosaicMix += ((s.cell ? 1 : 0) - mosaicMix) * 0.05;
      } else {
        mosaicMix = s.cell ? 1 : 0;
        posAttr.needsUpdate = true;
        colAttr.needsUpdate = true;
      }
      material.uniforms.uIntensity.value = intensity;
      material.uniforms.uMosaic.value = mosaicMix;
      if (s.cell) material.uniforms.uCell.value = s.cell;
    }
    renderer.render(scene, camera);
  };
  raf = requestAnimationFrame(frame);

  return {
    setShape: (key) => void apply(key, true),
    kick: (dy) => {
      kick = Math.max(-60, Math.min(60, kick + dy));
    },
    dispose: () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(resizeTimer);
      ro.disconnect();
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("blur", onLeave);
      geometry.dispose();
      material.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}
