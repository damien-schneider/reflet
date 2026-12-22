import {
  CalendarBlankIcon,
  CheckCircleIcon,
  LinkBreakIcon,
  PauseCircleIcon,
} from "@phosphor-icons/react";
import type { ReactNode } from "react";
import { EmptyState } from "@/components/state/empty-state";
import { SurveyFrame } from "@/features/surveys/components/link/survey-frame";
import type {
  ClosedLink,
  LinkPage,
} from "@/features/surveys/lib/respond/link-types";

interface MessageCopy {
  description: string;
  icon: ReactNode;
  title: string;
}

const formatOpensAt = (opensAt: number): string =>
  new Date(opensAt).toLocaleString(undefined, {
    dateStyle: "long",
    timeStyle: "short",
  });

const closedCopy = ({ closure, opensAt }: ClosedLink): MessageCopy => {
  switch (closure) {
    case "not_started":
      return {
        description: "Come back then to answer it.",
        icon: <CalendarBlankIcon aria-hidden="true" />,
        title:
          opensAt === undefined
            ? "This survey hasn’t opened yet"
            : `This survey opens on ${formatOpensAt(opensAt)}`,
      };
    case "ended":
      return {
        description: "It’s no longer taking answers. Thanks for stopping by.",
        icon: <CheckCircleIcon aria-hidden="true" />,
        title: "This survey has ended",
      };
    case "full":
      return {
        description:
          "It reached the number of answers it was collecting. Thanks for stopping by.",
        icon: <CheckCircleIcon aria-hidden="true" />,
        title: "This survey is full",
      };
    default:
      return {
        description:
          "Ask the person who shared it when it will be open for answers.",
        icon: <PauseCircleIcon aria-hidden="true" />,
        title: "This survey isn’t taking answers",
      };
  }
};

const copyFor = (link: LinkPage | null): MessageCopy => {
  if (link === null) {
    return {
      description:
        "The link may be mistyped or turned off. Ask the person who shared it for a new link.",
      icon: <LinkBreakIcon aria-hidden="true" />,
      title: "This survey isn’t available",
    };
  }
  return link.availability === "closed"
    ? closedCopy(link)
    : {
        description:
          "Thanks, your answers are already saved. There’s nothing more to do.",
        icon: <CheckCircleIcon aria-hidden="true" />,
        title: "You already answered this survey",
      };
};

/** Why there is nothing to answer behind this link. */
export function LinkMessage({ link }: { link: LinkPage | null }) {
  return (
    <SurveyFrame organization={link?.organization}>
      <EmptyState headingLevel={1} {...copyFor(link)} />
    </SurveyFrame>
  );
}
