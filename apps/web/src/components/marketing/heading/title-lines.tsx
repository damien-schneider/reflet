import { cn } from "@ctrl-ui/react/lib/cn";
import { Fragment } from "react";

interface TitleLinesProps {
  /** For every line of the headline. */
  className?: string;
  lines: readonly string[];
}

/**
 * A headline that breaks where we want it to, and between words when a line
 * does not fit. A hyphen is no place to break a headline.
 */
export function TitleLines({ className, lines }: TitleLinesProps) {
  return lines.map((line) => (
    <span className={cn("block text-balance", className)} key={line}>
      {Array.from(line.matchAll(/\S+/g), ({ 0: word, index }) => (
        <Fragment key={index}>
          <span className="whitespace-nowrap max-[17rem]:whitespace-normal">
            {word}
          </span>{" "}
        </Fragment>
      ))}
    </span>
  ));
}
