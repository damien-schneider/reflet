"use client";

import { cn } from "@ctrl-ui/react/lib/cn";
import { Text } from "@ctrl-ui/react/ui/typography";
import Link from "next/link";
import { useEffect, useRef } from "react";
import { RelativeAge } from "@/components/list/relative-age";
import { PersonAvatar } from "@/components/person/person-avatar";
import type { ResponseItem } from "@/features/surveys/hooks/responses/use-response-items";
import {
  respondentName,
  STATUS_WORDS,
} from "@/features/surveys/lib/responses/response-words";

interface ResponseRowProps {
  href: string;
  isOpen: boolean;
  /** False while the newest one is open only because nobody picked another. */
  isPicked: boolean;
  item: ResponseItem;
  /** Reading one question: the words come first, then who said them. */
  leadsWithAnswer: boolean;
  onOpen: () => void;
}

function PersonFirst({ item: { at, line, respondent, status } }: RowItem) {
  return (
    <>
      <PersonAvatar person={respondent} size={32} />
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="flex items-center gap-2">
          <Text as="span" className="min-w-0 flex-1 truncate" weight="medium">
            {respondentName(respondent)}
          </Text>
          <RelativeAge at={at} className="shrink-0" size="caption" />
        </span>
        <Text as="span" className="block truncate" size="label" tone="muted">
          {status === "completed" || !line.isAnswer
            ? null
            : `${STATUS_WORDS[status]} · `}
          {line.text}
        </Text>
      </span>
    </>
  );
}

function AnswerFirst({ item: { at, line, respondent } }: RowItem) {
  return (
    <span className="flex min-w-0 flex-1 flex-col gap-1">
      <Text
        as="span"
        className="line-clamp-6 text-pretty wrap-anywhere whitespace-pre-line"
      >
        {line.text}
      </Text>
      <span className="flex items-center gap-2">
        <Text
          as="span"
          className="min-w-0 flex-1 truncate"
          size="caption"
          tone="muted"
        >
          {respondentName(respondent)}
        </Text>
        <RelativeAge at={at} className="shrink-0" size="caption" />
      </span>
    </span>
  );
}

type RowItem = Pick<ResponseRowProps, "item">;

/** Keeps the open row in sight while J and K walk through a long list. */
function useRevealWhenOpen(isOpen: boolean) {
  const ref = useRef<HTMLAnchorElement>(null);
  useEffect(() => {
    if (isOpen) {
      ref.current?.scrollIntoView({ block: "nearest" });
    }
  }, [isOpen]);
  return ref;
}

export function ResponseRow({
  href,
  isOpen,
  isPicked,
  item,
  leadsWithAnswer,
  onOpen,
}: ResponseRowProps) {
  const ref = useRevealWhenOpen(isOpen);
  return (
    <Link
      aria-current={isOpen ? "true" : undefined}
      className={cn(
        "flex w-full scroll-my-2 items-center gap-3 rounded-lg px-3 py-2.5 outline-offset-[-2px] transition-colors duration-(--duration-fast)",
        isOpen ? "bg-selected" : "hover:bg-hover",
        // A phone shows the list alone, where nothing is open until it is picked.
        !isPicked && "max-md:bg-transparent"
      )}
      href={href}
      onNavigate={(event) => {
        event.preventDefault();
        onOpen();
      }}
      prefetch={false}
      ref={ref}
    >
      {leadsWithAnswer ? (
        <AnswerFirst item={item} />
      ) : (
        <PersonFirst item={item} />
      )}
    </Link>
  );
}
