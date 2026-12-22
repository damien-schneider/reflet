"use client";

import { Text } from "@ctrl-ui/react/ui/typography";
import { api } from "@reflet/backend/convex/_generated/api";
import { useQuery } from "convex/react";
import { FactRow } from "@/features/changelog/components/publication/facts/fact-row";
import { MilestoneField } from "@/features/changelog/components/publication/facts/milestone-field";
import { PublishTime } from "@/features/changelog/components/publication/facts/publish-time";
import { VersionField } from "@/features/changelog/components/publication/facts/version-field";
import type { ReleaseEditing } from "@/features/changelog/hooks/editor/use-release-editing";
import { timeLabel } from "@/features/changelog/lib/releases/release-copy";

/** When, which version, and the milestone it completes. */
export function ReleaseFacts({ editing }: { editing: ReleaseEditing }) {
  const { numbering, org, text } = editing;
  const { release } = text;
  const milestones = useQuery(api.organizations.milestones.list, {
    organizationId: org._id,
  });
  const milestone =
    milestones?.find(({ _id }) => _id === release?.milestoneId) ?? null;

  return (
    <dl className="flex flex-col">
      {release?.publishedAt === undefined ? (
        <FactRow label="Publishes">
          <PublishTime editing={editing} milestone={milestone} />
        </FactRow>
      ) : (
        <FactRow label="Published">
          <Text numeric size="label">
            {timeLabel(release.publishedAt)}
          </Text>
        </FactRow>
      )}
      <FactRow label="Version">
        <VersionField
          numbering={numbering}
          onChange={text.setVersion}
          value={text.version}
        />
      </FactRow>
      {milestones && (milestones.length > 0 || release?.milestoneId) ? (
        <FactRow label="Milestone">
          <MilestoneField
            milestones={milestones}
            saveRelease={text.saveRelease}
            value={release?.milestoneId}
          />
        </FactRow>
      ) : null}
    </dl>
  );
}
