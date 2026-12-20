import {
  siDocker,
  siExpress,
  siMongodb,
  siNextdotjs,
  siNodedotjs,
  siPostgresql,
  siReact,
  siRedux,
  siSocketdotio,
  siTailwindcss,
  siTypescript,
} from "simple-icons";
import { elements } from "@/lib/skills";

/** Official brand marks (24×24 SVG paths from Simple Icons), keyed by tool symbol. */
const paths: Record<string, string> = {
  Mg: siMongodb.path,
  Ex: siExpress.path,
  Re: siReact.path,
  No: siNodedotjs.path,
  Nx: siNextdotjs.path,
  Ts: siTypescript.path,
  Rn: siReact.path,
  Tw: siTailwindcss.path,
  Io: siSocketdotio.path,
  Pg: siPostgresql.path,
  Rx: siRedux.path,
  Dk: siDocker.path,
};

// Colours come from the toolkit data, already tuned to read on a dark page.
export const skillLogos: Record<string, { path: string; color: string }> = Object.fromEntries(
  elements.filter((el) => paths[el.symbol]).map((el) => [el.symbol, { path: paths[el.symbol], color: el.color }]),
);
