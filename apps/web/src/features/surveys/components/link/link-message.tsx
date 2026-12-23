import type { Icon } from "@phosphor-icons/react";
import {
  CalendarBlankIcon,
  CheckCircleIcon,
  LinkBreakIcon,
  PauseCircleIcon,
} from "@phosphor-icons/react";
import { SoloStatus } from "@/features/portal/shell/solo-status";
import type {
  ClosedLink,
  LinkPage,
} from "@/features/surveys/lib/respond/link-types";

interface MessageCopy {
  description: string;
  icon: Icon;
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
        icon: CalendarBlankIcon,
        title:
          opensAt === undefined
            ? "This survey hasn’t opened yet"
            : `This survey opens on ${formatOpensAt(opensAt)}`,
      };
    case "ended":
      return {
        description: "It’s no longer taking answers. Thanks for stopping by.",
        icon: CheckCircleIcon,
        title: "This survey has ended",
      };
    case "full":
      return {
        description:
          "It reached the number of answers it was collecting. Thanks for stopping by.",
        icon: CheckCircleIcon,
        title: "This survey is full",
      };
    default:
      return {
        description:
          "Ask the person who shared it when it will be open for answers.",
        icon: PauseCircleIcon,
        title: "This survey isn’t taking answers",
      };
  }
};

const copyFor = (link: LinkPage | null): MessageCopy => {
  if (link === null) {
    return {
      description:
        "The link may be mistyped or turned off. Ask the person who shared it for a new link.",
      icon: LinkBreakIcon,
      title: "This survey isn’t available",
    };
  }
  return link.availability === "closed"
    ? closedCopy(link)
    : {
        description:
          "Thanks, your answers are already saved. There’s nothing more to do.",
        icon: CheckCircleIcon,
        title: "You already answered this survey",
      };
};

/** Why there is nothing to answer behind this link. */
export function LinkMessage({ link }: { link: LinkPage | null }) {
  const { description, icon, title } = copyFor(link);
  const org = link?.organization;
  return (
    <SoloStatus
      icon={icon}
      shell={{
        href: org?.isPublic ? `/${org.slug}` : undefined,
        look: org,
        org,
      }}
      title={title}
      tone={link ? "brand" : "danger"}
    >
      {description}
    </SoloStatus>
  );
}
