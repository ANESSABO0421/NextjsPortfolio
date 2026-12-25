// Tiles every project loop into the one video the home page ring plays.
// Run it after adding, removing or reordering projects:  npm run films
// Needs ffmpeg and cwebp (brew install ffmpeg webp).
import { execFileSync } from "node:child_process";
import { readFileSync, rmSync } from "node:fs";

const film = new URL("../public/film/", import.meta.url).pathname;
const source = readFileSync(new URL("../src/lib/projects.ts", import.meta.url), "utf8");
const ids = [...source.matchAll(/^ {4}id: "([^"]+)"/gm)].map((match) => match[1]);
if (!ids.length || ids.length > 9) throw new Error(`The ring holds 1 to 9 films, found ${ids.length}.`);

const SECONDS = 10;
const inputs = ids.flatMap((id) => ["-stream_loop", "-1", "-t", String(SECONDS), "-i", `${film}${id}.mp4`]);
const tiles = ids.map((_, i) => `[${i}:v]fps=30,scale=640:360:flags=lanczos,setsar=1[t${i}]`);
const blanks = Array.from({ length: 9 - ids.length }, (_, i) => `color=0x2b1a7e:s=640x360:r=30:d=${SECONDS}[t${ids.length + i}]`);
const all = Array.from({ length: 9 }, (_, i) => `[t${i}]`).join("");
const layout = Array.from({ length: 9 }, (_, i) => `${(i % 3) * 640}_${Math.floor(i / 3) * 360}`).join("|");
const graph = [...tiles, ...blanks, `${all}xstack=inputs=9:layout=${layout}:shortest=1,trim=duration=${SECONDS}[v]`].join(";");

execFileSync("ffmpeg", ["-v", "error", "-y", ...inputs, "-filter_complex", graph, "-map", "[v]", "-an", "-c:v", "libx264", "-preset", "slow", "-tune", "animation", "-crf", "28", "-pix_fmt", "yuv420p", "-g", "60", "-movflags", "+faststart", `${film}orbit.mp4`], { stdio: "inherit" });
execFileSync("ffmpeg", ["-v", "error", "-y", "-i", `${film}orbit.mp4`, "-frames:v", "1", `${film}orbit.png`]);
execFileSync("cwebp", ["-quiet", "-q", "62", "-m", "6", `${film}orbit.png`, "-o", `${film}orbit.webp`]);
rmSync(`${film}orbit.png`);
console.log(`orbit.mp4 rebuilt from ${ids.length} films: ${ids.join(", ")}`);
