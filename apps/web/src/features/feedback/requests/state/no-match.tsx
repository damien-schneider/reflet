import { Button } from "@ctrl-ui/react/ui/button";
import { MagnifyingGlassIcon } from "@phosphor-icons/react";
import { EmptyState } from "@/components/state/empty-state";

interface NoMatchProps {
  onClear: () => void;
  query: string;
}

/** The filters hide everything. One click brings it back. */
export function NoMatch({ onClear, query }: NoMatchProps) {
  const words = query.trim();
  return (
    <EmptyState
      action={
        <Button onClick={onClear} variant="surface">
          Show all requests
        </Button>
      }
      description={
        words
          ? "Search looks at titles, texts and the people who wrote them."
          : "No request matches all of these filters."
      }
      icon={<MagnifyingGlassIcon aria-hidden="true" />}
      title={words ? `Nothing about “${words}”` : "Nothing here"}
    />
  );
}
