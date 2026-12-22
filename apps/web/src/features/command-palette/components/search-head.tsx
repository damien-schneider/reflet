import { Button } from "@ctrl-ui/react/ui/button";
import { CommandInput } from "@ctrl-ui/react/ui/command";
import { DialogClose } from "@ctrl-ui/react/ui/dialog";
import { Kbd } from "@ctrl-ui/react/ui/kbd";
import { Text } from "@ctrl-ui/react/ui/typography";
import { X } from "@phosphor-icons/react";
import { PersonAvatar } from "@/components/person/person-avatar";
import type { Person } from "@/lib/person";
import { personName } from "@/lib/person";

interface SearchHeadProps {
  onLeavePerson: () => void;
  onQueryChange: (query: string) => void;
  person: Person | undefined;
  query: string;
}

/** Whose things are listed, with the way back to everybody. */
function PersonStrip({
  onLeave,
  person,
}: {
  onLeave: () => void;
  person: Person;
}) {
  const name = personName(person);
  return (
    <div className="bg-hover flex items-center gap-2 rounded-md py-1 ps-1.5 pe-1">
      <PersonAvatar person={person} size={20} />
      <Text
        as="span"
        className="max-w-40 truncate"
        size="label"
        weight="medium"
      >
        {name}
      </Text>
      <Button
        aria-label={`Stop looking at ${name}`}
        iconOnly
        onClick={onLeave}
        size="xs"
        variant="ghost"
      >
        <X aria-hidden="true" />
      </Button>
    </div>
  );
}

/** One line to type in. It stays put while the results change below. */
export function SearchHead({
  onLeavePerson,
  onQueryChange,
  person,
  query,
}: SearchHeadProps) {
  const label = person
    ? `Search what ${personName(person)} sent`
    : "Search requests, people, pages and actions";
  return (
    <div className="flex items-center gap-2 pe-5">
      <div className="min-w-0 flex-1 [--control-h-lg:3.75rem] [--cui-popup-separator-color:transparent] [--padding-x:1rem] [--text-body:var(--text-body-lg)]">
        <CommandInput
          aria-label={label}
          onValueChange={onQueryChange}
          placeholder={person ? "Filter" : "Search or jump to"}
          value={query}
        />
      </div>
      {person ? <PersonStrip onLeave={onLeavePerson} person={person} /> : null}
      <DialogClose
        aria-label="Close search"
        className="-me-2 [--cui-button-padding-inline:0.375rem] pointer-coarse:-me-3 pointer-coarse:size-11"
        size="xs"
        variant="ghost"
      >
        <Kbd className="pointer-coarse:hidden">Esc</Kbd>
        <X aria-hidden="true" className="hidden pointer-coarse:block" />
      </DialogClose>
    </div>
  );
}
