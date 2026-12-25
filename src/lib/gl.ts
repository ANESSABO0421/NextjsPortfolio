/** The few WebGL2 chores every scene on the site shares. */

export function linkProgram(gl: WebGL2RenderingContext, vertex: string, fragment: string) {
  const program = gl.createProgram()!;
  for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    if (process.env.NODE_ENV !== "production" && !gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      console.error(gl.getShaderInfoLog(shader));
    }
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program) ?? "Shader link failed");
  return program;
}

/** A 1 × 1 placeholder, bound to `unit` for good. */
export function createTexture(gl: WebGL2RenderingContext, unit: number, pixel: number[]) {
  const texture = gl.createTexture()!;
  gl.activeTexture(gl.TEXTURE0 + unit);
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(pixel));
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  return texture;
}

export function uploadTexture(gl: WebGL2RenderingContext, unit: number, source: TexImageSource, mipmaps = false) {
  // Bitmaps from decodePicture are already flipped and premultiplied.
  const raw = !(source instanceof ImageBitmap);
  gl.activeTexture(gl.TEXTURE0 + unit);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, raw);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, raw);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
  if (!mipmaps) return;
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  const sharp = gl.getExtension("EXT_texture_filter_anisotropic");
  if (sharp) gl.texParameterf(gl.TEXTURE_2D, sharp.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, gl.getParameter(sharp.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
}

export type Picture = ImageBitmap | HTMLImageElement;

/** Decodes a picture away from the main thread, ready for uploadTexture. */
export async function decodePicture(source: string | HTMLImageElement): Promise<Picture> {
  try {
    return await createImageBitmap(typeof source === "string" ? await (await fetch(source)).blob() : source, { imageOrientation: "flipY", premultiplyAlpha: "premultiply" });
  } catch {
    // Browsers that cannot do that get the ordinary, slightly slower way.
    if (typeof source !== "string") return source;
    const image = new Image();
    image.src = source;
    await image.decode();
    return image;
  }
}

/**
 * Tells whether a video has a frame we have not uploaded yet. Films run at 30
 * frames a second and screens at 60 or more, so this halves the work.
 */
export class FrameWatch {
  private fresh = false;
  private last = -1;
  private stopped = false;
  private readonly exact: boolean;

  constructor(readonly video: HTMLVideoElement) {
    this.exact = "requestVideoFrameCallback" in video;
    if (this.exact) this.listen();
  }
  private listen() {
    this.video.requestVideoFrameCallback(() => {
      this.fresh = true;
      if (!this.stopped) this.listen();
    });
  }
  /** True once per new frame. */
  take() {
    if (this.video.readyState < 2) return false;
    if (!this.exact) {
      if (this.video.currentTime === this.last) return false;
      this.last = this.video.currentTime;
      return true;
    }
    const { fresh } = this;
    this.fresh = false;
    return fresh;
  }
  stop() {
    this.stopped = true;
  }
}
