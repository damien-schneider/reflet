import type { ReactNode } from "react";
import { CodeIcon } from "../../../feedback/ui/icons";
import { MicIcon } from "../../../sessions/ui/session-icons";
import type { SheetTab } from "../devtools-bar";
import { ChevronLeftIcon, InboxIcon, NotesIcon } from "../devtools-icons";
import { TabList } from "../tab-list";

const TABS: Record<SheetTab, { icon: ReactNode; label: string }> = {
  code: { icon: <CodeIcon />, label: "Code" },
  inbox: { icon: <InboxIcon />, label: "Board" },
  notes: { icon: <NotesIcon />, label: "Notes" },
  sessions: { icon: <MicIcon />, label: "Sessions" },
};

/** A drilled-in view: the header trades its tabs for the way back. */
export interface SheetPlace {
  backLabel: string;
  id: string;
  onBack: () => void;
}

export interface SheetNavigationState {
  onSelectTab: (tab: SheetTab) => void;
  place: SheetPlace | null;
  tab: SheetTab;
  tabs: SheetTab[];
}

export function SheetNavigation({
  onSelectTab,
  place,
  tab,
  tabs,
}: SheetNavigationState) {
  if (place) {
    return (
      <button
        aria-label={`Back to ${place.backLabel}`}
        className="dt-sheet-back"
        onClick={place.onBack}
        type="button"
      >
        <ChevronLeftIcon />
        {place.backLabel}
      </button>
    );
  }
  if (tabs.length === 1) {
    return (
      <h2 className="dt-sheet-title" tabIndex={-1}>
        {TABS[tab].icon}
        {TABS[tab].label}
      </h2>
    );
  }
  return (
    <TabList
      onSelect={onSelectTab}
      options={tabs.map((option) => ({
        content: (
          <>
            {TABS[option].icon}
            {TABS[option].label}
          </>
        ),
        value: option,
      }))}
      selected={tab}
    />
  );
}
