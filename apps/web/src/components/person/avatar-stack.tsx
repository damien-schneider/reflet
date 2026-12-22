import { cn } from "@ctrl-ui/react/lib/cn";
import { AvatarGroup } from "@ctrl-ui/react/ui/avatar";
import { Text } from "@ctrl-ui/react/ui/typography";
import type { AvatarSize } from "@/components/person/person-avatar";
import { PersonAvatar } from "@/components/person/person-avatar";
import type { Person } from "@/lib/person";
import { personName } from "@/lib/person";

const NAMES = new Intl.ListFormat("en", { type: "conjunction" });

const peopleLabel = (names: string[], hiddenCount: number): string =>
  NAMES.format(hiddenCount > 0 ? [...names, `${hiddenCount} more`] : names);

interface AvatarStackProps {
  className?: string;
  max?: number;
  people: readonly (Person & { id: string })[];
  size?: AvatarSize;
  /** How many there are when `people` is only the first page. */
  total?: number;
}

export function AvatarStack({
  className,
  max = 3,
  people,
  size = 24,
  total = people.length,
}: AvatarStackProps) {
  const shown = people.slice(0, max);
  const hiddenCount = Math.max(total - shown.length, 0);
  if (shown.length === 0) {
    return null;
  }
  return (
    <span className={cn("inline-flex items-center gap-1.5", className)}>
      <AvatarGroup aria-label={peopleLabel(shown.map(personName), hiddenCount)}>
        {shown.map((person) => (
          <PersonAvatar key={person.id} person={person} size={size} />
        ))}
      </AvatarGroup>
      {hiddenCount > 0 ? (
        <Text aria-hidden="true" as="span" numeric size="caption" tone="muted">
          +{hiddenCount}
        </Text>
      ) : null}
    </span>
  );
}
