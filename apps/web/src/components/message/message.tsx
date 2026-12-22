import { cn } from "@ctrl-ui/react/lib/cn";
import { Text } from "@ctrl-ui/react/ui/typography";
import type { ReactNode } from "react";
import type {
  MessageDensity,
  MessageTone,
} from "@/components/message/message-head";
import { MessageHead } from "@/components/message/message-head";
import { PersonAvatar } from "@/components/person/person-avatar";
import { PersonHover } from "@/components/person/person-hover";
import type { Person } from "@/lib/person";
import { personName } from "@/lib/person";

const DENSITY = {
  comfortable: { avatar: 36, body: "body-lg", column: "gap-1.5" },
  compact: { avatar: 28, body: "body", column: "gap-1" },
} as const;

function MessageActions({ children }: { children: ReactNode }) {
  return (
    <div className="bg-card shadow-raised absolute -top-1.5 right-0 flex gap-0.5 rounded-md opacity-0 transition-opacity duration-(--duration-fast) group-hover/message:opacity-100 focus-within:opacity-100 has-data-popup-open:opacity-100 pointer-coarse:bg-transparent pointer-coarse:opacity-100 pointer-coarse:shadow-none">
      {children}
    </div>
  );
}

function MessageBody({
  children,
  size,
}: {
  children: ReactNode;
  size: "body" | "body-lg";
}) {
  return (
    <div
      className={cn(
        "text-prose max-w-150 min-w-0",
        typeof children === "string" && "whitespace-pre-wrap"
      )}
    >
      <Text as="div" className="break-words" size={size}>
        {children}
      </Text>
    </div>
  );
}

interface MessageProps {
  /** Icon buttons for the corner. They appear on hover, focus and touch. */
  actions?: ReactNode;
  /** The team or company, before the time: "Acme team". */
  affiliation?: string;
  /** Files, a linked request, a quote. */
  attached?: ReactNode;
  author: Person;
  /** Another mark than their picture, e.g. the logo of the team that answers. */
  avatar?: ReactNode;
  /** Opens from the avatar and the name. Mounted only while it is open. */
  card?: ReactNode;
  children: ReactNode;
  className?: string;
  delivery?: ReactNode;
  density?: MessageDensity;
  /** Who a note is kept from: "Sofia". */
  hiddenFrom?: string | null;
  time?: ReactNode;
  tone?: MessageTone;
}

export function Message({
  actions,
  affiliation,
  attached,
  author,
  avatar,
  card,
  children,
  className,
  delivery,
  density = "compact",
  hiddenFrom,
  time,
  tone = "customer",
}: MessageProps) {
  const isNote = tone === "note";
  const name = personName(author);
  const withCard = (node: ReactNode, isRedundant = false) =>
    card ? (
      <PersonHover card={card} isRedundant={isRedundant} name={name}>
        {node}
      </PersonHover>
    ) : (
      node
    );
  return (
    <article
      aria-label={isNote ? `Team note from ${name}` : `Message from ${name}`}
      className={cn(
        "group/message relative flex w-full items-start gap-3",
        isNote && "bg-well -mx-3 w-[calc(100%+1.5rem)] rounded-lg p-3",
        className
      )}
      data-tone={tone}
    >
      {withCard(
        avatar ?? (
          <PersonAvatar person={author} size={DENSITY[density].avatar} />
        ),
        true
      )}
      <div
        className={cn("flex min-w-0 flex-1 flex-col", DENSITY[density].column)}
      >
        <MessageHead
          affiliation={affiliation}
          className={cn(actions && "pointer-coarse:pr-22")}
          density={density}
          frameName={withCard}
          hiddenFrom={hiddenFrom}
          name={name}
          time={time}
          tone={tone}
        />
        <MessageBody size={DENSITY[density].body}>{children}</MessageBody>
        {attached ? <div className="mt-1.5 max-w-150">{attached}</div> : null}
        {delivery}
      </div>
      {actions ? <MessageActions>{actions}</MessageActions> : null}
    </article>
  );
}
