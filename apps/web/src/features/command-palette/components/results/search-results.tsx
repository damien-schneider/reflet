import { CommandGroup, CommandList } from "@ctrl-ui/react/ui/command";
import { Text } from "@ctrl-ui/react/ui/typography";
import { ListSkeleton } from "@/components/list/list-skeleton";
import { SearchResult } from "@/features/command-palette/components/results/search-result";
import type {
  SearchGroup,
  SearchRow,
} from "@/features/command-palette/lib/rows/search-row";

function GroupHeading({ count, label }: Pick<SearchGroup, "count" | "label">) {
  return (
    <span className="flex items-center gap-1.5">
      <Text as="span" size="caption" weight="medium">
        {label}
      </Text>
      {count ? (
        <Text as="span" size="caption" weight="normal">
          {count}
        </Text>
      ) : null}
    </span>
  );
}

interface SearchResultsProps {
  activeId: string | undefined;
  /** Said when nothing is there to pick. */
  emptyText: string;
  failureText: string;
  groups: readonly SearchGroup[];
  /** The pages and actions on this device are found without the server. */
  hasFailed: boolean;
  isSearching: boolean;
  onOpen: (row: SearchRow) => void;
}

export function SearchResults({
  activeId,
  emptyText,
  failureText,
  groups,
  hasFailed,
  isSearching,
  onOpen,
}: SearchResultsProps) {
  const isEmpty = groups.length === 0;
  return (
    <>
      <CommandList aria-busy={isSearching} aria-label="Results">
        {isEmpty && isSearching ? (
          <ListSkeleton label="Searching" rows={3} shape="message" />
        ) : null}
        {isEmpty && !(isSearching || hasFailed) ? (
          <div className="px-3 py-8 text-center">
            <Text as="p" size="body" tone="muted">
              {emptyText}
            </Text>
          </div>
        ) : null}
        {groups.map(({ count, id, label, rows }) => (
          <CommandGroup
            heading={<GroupHeading count={count} label={label} />}
            key={id}
            value={id}
          >
            {rows.map((row) => (
              <SearchResult
                isActive={row.id === activeId}
                key={row.id}
                onOpen={onOpen}
                row={row}
              />
            ))}
          </CommandGroup>
        ))}
      </CommandList>
      {hasFailed ? (
        <div className="px-4 py-3" role="alert">
          <Text as="p" size="label" tone="muted">
            {failureText}
          </Text>
        </div>
      ) : null}
    </>
  );
}
