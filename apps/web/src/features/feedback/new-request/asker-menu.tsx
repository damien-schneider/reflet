"use client";

import {
  Command,
  CommandEmpty,
  CommandInput,
  CommandItem,
  CommandList,
} from "@ctrl-ui/react/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@ctrl-ui/react/ui/popover";
import { Text } from "@ctrl-ui/react/ui/typography";
import { UserPlusIcon } from "@phosphor-icons/react";
import { api } from "@reflet/backend/convex/_generated/api";
import { isValidEmail } from "@reflet/backend/convex/shared/validators";
import type { FunctionReturnType } from "convex/server";
import type { ReactElement } from "react";
import { useState } from "react";
import { PersonAvatar } from "@/components/person/person-avatar";
import type { Asker } from "@/features/feedback/new-request/request-draft";
import type { RequestWorkspace } from "@/features/feedback/workspace/types";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { useHighlight } from "@/hooks/use-highlight";
import { useSideQuery } from "@/hooks/use-side-query";
import type { Person } from "@/lib/person";
import { personName } from "@/lib/person";

const SEARCH_DELAY_MS = 200;
const MIN_LENGTH = 2;

type FoundPerson = NonNullable<
  FunctionReturnType<typeof api.organizations.content_search.searchWorkspace>
>["people"]["items"][number];

const showAll = () => 1;

function AskerItem({
  company,
  onSelect,
  person,
  value,
}: {
  company?: string | null;
  onSelect: () => void;
  person: Person;
  value: string;
}) {
  const detail = [person.name ? person.email : null, company]
    .filter(Boolean)
    .join(", ");
  return (
    <CommandItem onSelect={onSelect} value={value}>
      <PersonAvatar person={person} size={24} />
      <span className="flex min-w-0 flex-1 flex-col">
        <Text as="span" className="truncate" size="label">
          {personName(person)}
        </Text>
        {detail ? (
          <Text as="span" className="truncate" size="caption" tone="muted">
            {detail}
          </Text>
        ) : null}
      </span>
    </CommandItem>
  );
}

const toAsker = ({ email, id, image, name }: FoundPerson): Asker => ({
  person: { avatarUrl: image, email, name },
  target: { externalUserId: id },
});

const emptyText = (typed: string, hasFailed: boolean): string => {
  if (hasFailed) {
    return "Couldn’t search. Change a letter to try again.";
  }
  return typed.length < MIN_LENGTH
    ? "Type a name or an email."
    : "Nobody found. Type a full email to add somebody new.";
};

interface AskerListProps {
  onSelect: (asker: Asker) => void;
  workspaceId: RequestWorkspace["id"];
}

function AskerList({ onSelect, workspaceId }: AskerListProps) {
  const [typed, setTyped] = useState("");
  const query = useDebouncedValue(typed.trim(), SEARCH_DELAY_MS);
  const { data: found, hasFailed } = useSideQuery(
    api.organizations.content_search.searchWorkspace,
    query.length >= MIN_LENGTH
      ? { organizationId: workspaceId, query, scope: "people" }
      : "skip"
  );
  const people = found?.people.items ?? [];
  const email = typed.trim().toLowerCase();
  const isNew =
    isValidEmail(email) &&
    people.every((person) => person.email?.toLowerCase() !== email);
  const highlight = useHighlight([
    ...people.map(({ id }) => id),
    ...(isNew ? [email] : []),
  ]);
  return (
    <Command
      chrome="embedded"
      filter={showAll}
      label="Find a customer"
      {...highlight}
    >
      <CommandInput
        onValueChange={setTyped}
        placeholder="Name or email"
        value={typed}
      />
      <CommandList>
        <CommandEmpty>
          <Text size="label" tone="muted">
            {emptyText(typed.trim(), hasFailed)}
          </Text>
        </CommandEmpty>
        {people.map((person) => (
          <AskerItem
            company={person.company}
            key={person.id}
            onSelect={() => onSelect(toAsker(person))}
            person={toAsker(person).person}
            value={person.id}
          />
        ))}
        {isNew ? (
          <CommandItem
            onSelect={() => onSelect({ person: { email }, target: { email } })}
            value={email}
          >
            <UserPlusIcon aria-hidden="true" />
            <Text as="span" className="min-w-0 flex-1 truncate" size="label">
              Add {email}
            </Text>
          </CommandItem>
        ) : null}
      </CommandList>
    </Command>
  );
}

interface AskerMenuProps extends AskerListProps {
  /** The button that opens the menu. */
  children: ReactElement;
}

/** Picks the customer a teammate writes for, or adds one by email. */
export function AskerMenu({ children, onSelect, workspaceId }: AskerMenuProps) {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <Popover onOpenChange={setIsOpen} open={isOpen}>
      <PopoverTrigger render={children} />
      <PopoverContent
        align="start"
        aria-label="Choose a customer"
        className="w-75"
        padding="none"
      >
        <AskerList
          onSelect={(asker) => {
            setIsOpen(false);
            onSelect(asker);
          }}
          workspaceId={workspaceId}
        />
      </PopoverContent>
    </Popover>
  );
}
