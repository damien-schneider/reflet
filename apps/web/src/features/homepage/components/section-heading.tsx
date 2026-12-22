import { cn } from "@ctrl-ui/react/lib/cn";
import { Heading, Text } from "@ctrl-ui/react/ui/typography";
import type { ReactNode } from "react";
import { Fragment } from "react";

interface SectionHeadingProps {
  children?: ReactNode;
  className?: string;
  id: string;
  lede: string;
  /** One entry per line of the headline. */
  title: readonly string[];
}

/** A large title on the left, what it means on the right. */
export function SectionHeading({
  children,
  className,
  id,
  lede,
  title,
}: SectionHeadingProps) {
  return (
    <div
      className={cn(
        "grid gap-x-16 gap-y-6 xl:grid-cols-[minmax(max-content,1fr)_minmax(0,35rem)]",
        className
      )}
    >
      <Heading id={id} level={2} size="heading-1">
        {title.map((line) => (
          <span className="block text-balance max-[22rem]:inline" key={line}>
            {line.split(" ").map((word) => (
              <Fragment key={word}>
                {/* A hyphen is no place to break a headline. */}
                <span className="whitespace-nowrap">{word}</span>{" "}
              </Fragment>
            ))}
          </span>
        ))}
      </Heading>
      <div className="flex flex-col gap-7 xl:pt-2">
        <div className="text-prose max-w-[38rem]">
          <Text as="p" size="body-lg">
            {lede}
          </Text>
        </div>
        {children}
      </div>
    </div>
  );
}
