import { Button } from "@ctrl-ui/react/ui/button";
import { Text } from "@ctrl-ui/react/ui/typography";
import type { InboxLocation } from "@/features/inbox/lib/inbox-location";
import { EVERYONE, MINE } from "@/features/inbox/lib/inbox-location";

interface InboxListEmptyProps {
  location: Pick<InboxLocation, "owner" | "view">;
  onClearSearch: () => void;
  onShowEveryone: () => void;
  search: string;
}

const emptyLine = ({ owner, view }: InboxListEmptyProps["location"]) => {
  if (owner !== EVERYONE) {
    return owner === MINE
      ? "Nothing is assigned to you."
      : "Nothing here for this choice.";
  }
  return view === "closed"
    ? "Conversations you close are kept here."
    : "New messages show up here.";
};

/** Why the list is empty, and the way back to one that is not. */
export function InboxListEmpty({
  location,
  onClearSearch,
  onShowEveryone,
  search,
}: InboxListEmptyProps) {
  const isFiltered = location.owner !== EVERYONE;
  return (
    <div className="flex flex-col items-start gap-1.5 px-3 pt-2" role="status">
      <Text className="break-words" tone="muted">
        {search ? `No conversation matches “${search}”.` : emptyLine(location)}
      </Text>
      {search ? (
        <Button onClick={onClearSearch} variant="link">
          Clear search
        </Button>
      ) : null}
      {!search && isFiltered ? (
        <Button onClick={onShowEveryone} variant="link">
          Show everyone's
        </Button>
      ) : null}
    </div>
  );
}
