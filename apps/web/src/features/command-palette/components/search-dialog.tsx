"use client";

import { cn } from "@ctrl-ui/react/lib/cn";
import { Command } from "@ctrl-ui/react/ui/command";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@ctrl-ui/react/ui/dialog";
import type { MemberOrganization } from "@reflet/backend/convex/organizations/queries";
import { useAtom } from "jotai";
import type { KeyboardEvent } from "react";
import { SearchResults } from "@/features/command-palette/components/results/search-results";
import { SearchFoot } from "@/features/command-palette/components/search-foot";
import { SearchHead } from "@/features/command-palette/components/search-head";
import { useLeaveFor } from "@/features/command-palette/hooks/use-leave-for";
import { useSearchShortcut } from "@/features/command-palette/hooks/use-search-shortcut";
import { useSearchState } from "@/features/command-palette/hooks/use-search-state";
import type { SearchRow } from "@/features/command-palette/lib/rows/search-row";
import type { Section } from "@/features/dashboard/lib/navigation/sections";
import { isWorkspaceAdmin } from "@/features/organizations/lib/workspace-role";
import { useDeparture } from "@/hooks/use-departure";
import { useFocusReturn } from "@/hooks/use-focus-return";
import { isModEnter } from "@/lib/mod-enter";
import type { Person } from "@/lib/person";
import { personName } from "@/lib/person";
import { commandPaletteOpenAtom } from "@/store/dashboard-atoms";

interface SearchPlace {
  org: MemberOrganization | undefined;
  sections: readonly Section[];
}

/** Roomier than a menu: rows of two lines that are read, not only picked. */
const ROW_KNOBS =
  "[--cui-popup-command-heading-padding-block:0.75rem_0.375rem] [--cui-popup-command-heading-padding-inline:0.75rem] [--cui-popup-item-highlight-background:var(--selected)] [--cui-popup-item-padding-block:0.5rem] [--cui-popup-item-padding-inline:0.75rem] [--cui-popup-item-radius:1rem] [--cui-popup-list-max-height:min(60dvh,32rem)]";

const hintFor = (org: SearchPlace["org"]): string | null => {
  if (!org) {
    return null;
  }
  return isWorkspaceAdmin(org.role)
    ? "Type inbox: or people: to narrow"
    : "Type feedback: or changelog: to narrow";
};

/** The dialog searches the workspace, or what one person sent. */
const wordsFor = (org: SearchPlace["org"], person: Person | undefined) => {
  if (!person) {
    return {
      emptyText: "Nothing found. Try another word.",
      failureText:
        "Couldn’t search your workspace. Change a letter to try again.",
      hint: hintFor(org),
      label: "Search requests, people, pages and actions",
    };
  }
  const name = personName(person);
  return {
    emptyText: `Nothing here from ${name}.`,
    failureText: `Couldn’t look up what ${name} sent. Go back and try again.`,
    hint: "Backspace to search everything",
    label: `Search what ${name} sent`,
  };
};

/** Everything about one search. It starts over each time the dialog opens. */
function SearchPanel({
  onClose,
  org,
  sections,
}: SearchPlace & { onClose: () => void }) {
  const search = useSearchState({ org, sections });
  const { active, person, query } = search;
  const leaveFor = useLeaveFor();
  const { hint, label, ...words } = wordsFor(org, person);

  const open = ({ target }: SearchRow, isNewTab = false) => {
    if (target.kind === "person") {
      search.choosePerson(target);
      return;
    }
    if (target.kind === "query") {
      search.type(target.query);
      return;
    }
    onClose();
    leaveFor(target, isNewTab);
  };

  const handleKeys = (event: KeyboardEvent) => {
    if (isModEnter(event) && active) {
      event.preventDefault();
      open(active, true);
    }
    if (event.key === "Backspace" && person && query === "") {
      event.preventDefault();
      search.leavePerson();
    }
  };

  return (
    <Command
      chrome="embedded"
      className={cn("flex max-h-[inherit] min-h-0 flex-col", ROW_KNOBS)}
      data-slot="dialog-root"
      label={label}
      loop
      onKeyDown={handleKeys}
      onValueChange={search.highlight}
      shouldFilter={false}
      value={active?.id ?? ""}
    >
      <SearchHead
        onLeavePerson={search.leavePerson}
        onQueryChange={search.type}
        person={person}
        query={query}
      />
      <SearchResults
        {...words}
        activeId={active?.id}
        groups={search.groups}
        hasFailed={search.hasFailed}
        isSearching={search.isSearching}
        onOpen={open}
      />
      <SearchFoot hint={hint} verb={active?.verb} />
    </Command>
  );
}

/** One place to find a request, a person or a page, and to do things. */
export function SearchDialog(place: SearchPlace) {
  const [isOpen, setIsOpen] = useAtom(commandPaletteOpenAtom);
  useDeparture(isOpen, () => setIsOpen(false));
  useFocusReturn(isOpen);
  useSearchShortcut();

  return (
    <Dialog onOpenChange={setIsOpen} open={isOpen}>
      <DialogContent
        className="top-28 max-h-[calc(100dvh-9rem)] overflow-hidden max-sm:top-3 max-sm:max-h-[calc(100dvh-1.5rem)]"
        showCloseButton={false}
        style={{ "--cui-popup-dialog-max-inline-size": "40rem" }}
      >
        <DialogTitle className="sr-only">Search</DialogTitle>
        <DialogDescription className="sr-only">
          Find requests, people, pages and actions
        </DialogDescription>
        <SearchPanel {...place} onClose={() => setIsOpen(false)} />
      </DialogContent>
    </Dialog>
  );
}
