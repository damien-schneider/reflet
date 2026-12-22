import { cn } from "@ctrl-ui/react/lib/cn";
import { Heading, Text } from "@ctrl-ui/react/ui/typography";
import type { ReactNode } from "react";
import { Fragment } from "react";
import { MarketingContainer } from "@/components/marketing/marketing-container";

interface PageHeadProps {
  /** What belongs next to the title: a switch, a link. */
  aside?: ReactNode;
  className?: string;
  kicker: string;
  lead: string;
  /** One entry per line of the headline on a wide screen. */
  title: readonly string[];
}

/** The top of a page: where you are, what it says, one thing to do about it. */
export function PageHead({
  aside,
  className,
  kicker,
  lead,
  title,
}: PageHeadProps) {
  return (
    <MarketingContainer
      className={cn(
        "flex flex-col gap-x-16 gap-y-8 pt-14 pb-12 lg:flex-row lg:items-end lg:justify-between lg:pt-24 lg:pb-16",
        className
      )}
    >
      <div className="flex max-w-[52rem] flex-col gap-5">
        <Text size="label" tone="success" weight="medium">
          {kicker}
        </Text>
        <Heading
          className="[--text-heading-1:clamp(2.5rem,1.7rem+3.3vw,4rem)]"
          level={1}
          size="heading-1"
        >
          {title.map((line) => (
            <span className="block text-balance" key={line}>
              {line.split(" ").map((word) => (
                <Fragment key={word}>
                  {/* A hyphen is no place to break a headline. */}
                  <span className="whitespace-nowrap">{word}</span>{" "}
                </Fragment>
              ))}
            </span>
          ))}
        </Heading>
        <div className="text-prose max-w-[45rem]">
          <Text as="p" className="text-pretty" size="body-lg">
            {lead}
          </Text>
        </div>
      </div>
      {aside ? <div className="shrink-0">{aside}</div> : null}
    </MarketingContainer>
  );
}
