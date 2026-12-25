import Image from "next/image";
import { lean } from "@/lib/people";
import css from "./lets-talk.module.css";

/**
 * "Let's talk", with him standing in for the l and leaning on the k. The words
 * are real text for screen readers and one drawing for everybody else. Where
 * everything goes is worked out in the stylesheet, from the font and the photo.
 */
export default function LetsTalk({ as: Tag = "h2", id, line = false }: { as?: "h1" | "h2"; id?: string; line?: boolean }) {
  return (
    <Tag id={id} className={`${css.phrase} shout`} data-line={line || undefined} data-phrase>
      <span className="sr-only">Let’s talk</span>
      <span className={`${css.word} ${css.lets}`} aria-hidden>
        {"Let’s".split("").map((letter, i) => (
          <i key={i} data-rise>
            {letter}
          </i>
        ))}
      </span>
      <span className={`${css.word} ${css.ta}`} aria-hidden>
        <i data-rise>t</i>
        <i data-rise>a</i>
      </span>
      <span className={`${css.word} ${css.l}`} aria-hidden data-plain>
        <i data-l>
          <i data-rise>l</i>
        </i>
      </span>
      <span className={css.k} aria-hidden data-k>
        <i data-rise>
          k<b className={css.stem} data-stem />
        </i>
      </span>
      <span className={css.slot}>
        <Image className={css.him} src={lean.src} alt="" width={lean.width} height={lean.height} sizes="(max-aspect-ratio: 11/10) 32vw, 18vw" draggable={false} data-him data-carry="lean" />
      </span>
    </Tag>
  );
}
