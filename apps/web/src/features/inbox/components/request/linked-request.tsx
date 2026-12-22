import { Button } from "@ctrl-ui/react/ui/button";
import { Text } from "@ctrl-ui/react/ui/typography";
import { EyeSlashIcon, RocketLaunchIcon } from "@phosphor-icons/react";
import { RequestLinkRow } from "@/components/request/request-link-row";
import type { InboxConversation } from "@/features/inbox/lib/inbox-types";

interface LinkedRequestProps {
  /** "Sofia". */
  name: string;
  /** Writes the good news in the composer. Left out when nobody can reply. */
  onTellThem?: () => void;
  orgSlug: string;
  request: NonNullable<InboxConversation["linkedRequest"]>;
}

/** The request this conversation is about, and what is left to do about it. */
export function LinkedRequest({
  name,
  onTellThem,
  orgSlug,
  request,
}: LinkedRequestProps) {
  const isShipped = request.status === "completed";
  return (
    <div className="flex flex-col gap-1.5">
      <RequestLinkRow
        href={`/dashboard/${orgSlug}/feedback/${request.id}`}
        stageName={request.stage?.name}
        status={request.status}
        title={request.title}
        voteCount={request.voteCount}
      />
      {isShipped && onTellThem ? (
        <div className="flex items-center gap-1.5 px-3">
          <RocketLaunchIcon
            aria-hidden="true"
            className="text-olive size-3.5 shrink-0"
          />
          <Text size="label" tone="muted">
            This one is done.
          </Text>
          <Button onClick={onTellThem} size="sm" variant="link">
            Tell {name}
          </Button>
        </div>
      ) : null}
      {request.isPublic ? null : (
        <div className="flex items-center gap-1.5 px-3">
          <EyeSlashIcon
            aria-hidden="true"
            className="text-muted-foreground size-3.5 shrink-0"
          />
          <Text size="label" tone="muted">
            Only your team sees this link.
          </Text>
        </div>
      )}
    </div>
  );
}
