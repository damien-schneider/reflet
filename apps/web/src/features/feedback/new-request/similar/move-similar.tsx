import { Button } from "@ctrl-ui/react/ui/button";
import { Text } from "@ctrl-ui/react/ui/typography";
import type { DraftStage } from "@/features/feedback/new-request/request-draft";
import type { RequestCard } from "@/features/feedback/workspace/types";

interface MoveSimilarProps {
  children: string;
  onMove: () => void;
  request: RequestCard;
  /** Where the new request would have gone. */
  stage: DraftStage;
}

/** Instead of a second request, the first one takes the place. */
export function MoveSimilar({
  children,
  onMove,
  request,
  stage,
}: MoveSimilarProps) {
  if (request.organizationStatus?._id === stage._id) {
    return (
      <Text as="span" className="shrink-0" size="caption" tone="muted">
        Here already
      </Text>
    );
  }
  return (
    <Button
      aria-label={`Move ${request.title} to ${stage.name}`}
      onClick={onMove}
      size="xs"
      variant="surface"
    >
      {children}
    </Button>
  );
}
