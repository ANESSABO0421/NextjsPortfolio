import { Fragment } from "react";

/**
 * Splits text into words wrapped twice (mask + inner) so each word can rise
 * into view. The space sits between the masks, where it can't collapse.
 * Screen readers get the plain sentence.
 */
export default function SplitWords({ text, className }: { text: string; className?: string }) {
  const words = text.split(" ");
  return (
    <span className={className}>
      <span className="sr-only">{text}</span>
      <span aria-hidden>
        {words.map((word, i) => (
          <Fragment key={i}>
            <span className="sw">
              <span className="sw-i">{word}</span>
            </span>
            {i < words.length - 1 ? " " : null}
          </Fragment>
        ))}
      </span>
    </span>
  );
}
