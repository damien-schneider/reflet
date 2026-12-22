import { Button } from "@ctrl-ui/react/ui/button";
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
      className="flex-1"
      description={
        words
          ? "Search looks at titles, texts and the people who wrote them."
          : "No request matches all of these filters."
      }
      title={words ? `Nothing about “${words}”` : "Nothing here"}
    />
  );
}
