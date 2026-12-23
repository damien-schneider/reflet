import { Text } from "@ctrl-ui/react/ui/typography";
import { STATUS_DEFINITIONS } from "@reflet/backend/convex/organizations/status_definitions";
import { PlayCard } from "@/features/homepage/components/hero/play/cards/play-card";
import { EXAMPLE } from "@/features/homepage/components/hero/play/play-moments";

interface ReleaseCardProps {
  ownQuestion: string | null;
  votes: number;
}

export function ReleaseCard({ ownQuestion, votes }: ReleaseCardProps) {
  const others = votes - 1;
  return (
    <PlayCard className="flex flex-col gap-2">
      <div className="flex items-center gap-2">
        <span className="bg-success text-success-foreground flex rounded-full px-2.5 py-0.5">
          <Text size="caption" weight="medium">
            {STATUS_DEFINITIONS.completed.name}
          </Text>
        </span>
        <Text size="caption" tone="muted">
          Changelog · December 12
        </Text>
      </div>
      <div className="flex flex-col gap-0.5">
        <Text as="p" className="wrap-anywhere" size="heading-4" weight="medium">
          {ownQuestion ?? EXAMPLE.release}
        </Text>
        <Text as="p" size="caption" tone="muted">
          {ownQuestion
            ? "You asked for it, and today it is in the app."
            : EXAMPLE.releaseNote}
        </Text>
      </div>
      <div className="flex items-center gap-2">
        <span aria-hidden="true" className="bg-olive size-2 rounded-full" />
        <Text numeric size="caption" weight="medium">
          {ownQuestion ? "You" : EXAMPLE.asker} and the {others} who agreed were
          told
        </Text>
      </div>
    </PlayCard>
  );
}
