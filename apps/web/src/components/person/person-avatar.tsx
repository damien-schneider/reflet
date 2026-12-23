import { cn } from "@ctrl-ui/react/lib/cn";
import type { AvatarBadgeStatus } from "@ctrl-ui/react/ui/avatar";
import {
  Avatar,
  AvatarBadge,
  AvatarFallback,
  AvatarImage,
} from "@ctrl-ui/react/ui/avatar";
import { Text } from "@ctrl-ui/react/ui/typography";
import { UserIcon } from "@phosphor-icons/react/ssr";
import type { Person } from "@/lib/person";
import { personInitials, personName } from "@/lib/person";

const SIZE_CLASS = {
  18: "[--cui-avatar-size:1.125rem]",
  20: "[--cui-avatar-size:1.25rem]",
  22: "[--cui-avatar-size:1.375rem]",
  24: "[--cui-avatar-size:1.5rem]",
  28: "[--cui-avatar-size:1.75rem]",
  32: "[--cui-avatar-size:2rem]",
  36: "[--cui-avatar-size:2.25rem]",
  48: "[--cui-avatar-size:3rem]",
  52: "[--cui-avatar-size:3.25rem]",
} as const;

export type AvatarSize = keyof typeof SIZE_CLASS;

/** Two letters stop being readable below this size. */
const TWO_LETTER_MIN_SIZE = 24;

function Initials({ children, size }: { children: string; size: AvatarSize }) {
  if (size < TWO_LETTER_MIN_SIZE) {
    return <span aria-hidden="true">{children.charAt(0)}</span>;
  }
  return (
    <Text
      aria-hidden="true"
      as="span"
      size={size >= 48 ? "label" : "micro"}
      weight="semibold"
    >
      {children}
    </Text>
  );
}

const STATUS_LABELS: Record<AvatarBadgeStatus, string> = {
  away: "Away",
  busy: "Busy",
  offline: "Offline",
  online: "Online",
};

interface PersonAvatarProps {
  className?: string;
  /** Reads the name out loud. Leave it off when the name is written next to it. */
  isLabelled?: boolean;
  person: Person;
  size?: AvatarSize;
  status?: AvatarBadgeStatus;
}

export function PersonAvatar({
  className,
  isLabelled = false,
  person,
  size = 28,
  status,
}: PersonAvatarProps) {
  const initials = personInitials(person);
  const name = personName(person);
  return (
    <Avatar
      aria-hidden={isLabelled || status ? undefined : true}
      className={cn(SIZE_CLASS[size], className)}
    >
      {person.avatarUrl ? (
        <AvatarImage
          alt={isLabelled ? name : ""}
          referrerPolicy="no-referrer"
          src={person.avatarUrl}
        />
      ) : null}
      <AvatarFallback>
        {initials ? (
          <Initials size={size}>{initials}</Initials>
        ) : (
          <UserIcon aria-hidden="true" className="size-[54%]" />
        )}
        {isLabelled ? <span className="sr-only">{name}</span> : null}
      </AvatarFallback>
      {status ? (
        <AvatarBadge label={STATUS_LABELS[status]} status={status} />
      ) : null}
    </Avatar>
  );
}
