import { cn } from "@ctrl-ui/react/lib/cn";
import { Heading, Text } from "@ctrl-ui/react/ui/typography";
import { PersonAvatar } from "@/components/person/person-avatar";
import type { Person } from "@/lib/person";

interface PanePersonProps {
  /** What they do here: "Maya Chen owns it". */
  children: React.ReactNode;
  person: Person;
}

export function PanePerson({ children, person }: PanePersonProps) {
  return (
    <span className="flex min-w-0 items-center gap-2">
      <Text as="span" className="truncate" size="label" tone="muted">
        {children}
      </Text>
      <PersonAvatar person={person} size={22} />
    </span>
  );
}

interface PaneHeadProps {
  /** Whose it is, at the far end. */
  children?: React.ReactNode;
  title: string;
}

/** Heads the second pane of a page. In a sheet, the sheet has the title. */
export function PaneHead({ children, title }: PaneHeadProps) {
  return (
    <header
      className={cn(
        "flex min-h-7.5 items-center justify-between gap-4",
        !children && "max-lg:hidden"
      )}
    >
      <Heading
        className="shrink-0 max-lg:hidden"
        level={2}
        size="label"
        weight="semibold"
      >
        {title}
      </Heading>
      {children}
    </header>
  );
}
