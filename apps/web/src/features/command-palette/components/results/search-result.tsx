import { CommandItem } from "@ctrl-ui/react/ui/command";
import { Kbd, KbdGroup } from "@ctrl-ui/react/ui/kbd";
import { Text } from "@ctrl-ui/react/ui/typography";
import { useAtomValue } from "jotai";
import { RelativeAge } from "@/components/list/relative-age";
import { SearchMark } from "@/features/command-palette/components/results/search-mark";
import type { SearchRow } from "@/features/command-palette/lib/rows/search-row";
import { singleKeysAtom } from "@/store/page-shortcuts";

function ResultEnd({ keys, meta, metaAt }: SearchRow) {
  const hasSingleKeys = useAtomValue(singleKeysAtom);
  if (metaAt !== undefined) {
    return <RelativeAge at={metaAt} />;
  }
  if (keys && hasSingleKeys) {
    return (
      <KbdGroup aria-hidden="true" className="gap-1 pointer-coarse:hidden">
        {keys.map((key) => (
          <Kbd key={key}>{key}</Kbd>
        ))}
      </KbdGroup>
    );
  }
  return meta ? (
    <Text as="span" className="shrink-0" size="label" tone="muted">
      {meta}
    </Text>
  ) : null;
}

interface SearchResultProps {
  isActive: boolean;
  onOpen: (row: SearchRow) => void;
  row: SearchRow;
}

export function SearchResult({ isActive, onOpen, row }: SearchResultProps) {
  return (
    <CommandItem
      className="cursor-pointer scroll-my-10 gap-3"
      onSelect={() => onOpen(row)}
      value={row.id}
    >
      <SearchMark isActive={isActive} mark={row.mark} />
      <span className="flex min-w-0 flex-1 flex-col">
        <Text as="span" className="truncate" size="body" weight="medium">
          {row.title}
        </Text>
        {row.snippet ? (
          <Text as="span" className="truncate" size="label" tone="muted">
            {row.snippet}
          </Text>
        ) : null}
      </span>
      <ResultEnd {...row} />
    </CommandItem>
  );
}
