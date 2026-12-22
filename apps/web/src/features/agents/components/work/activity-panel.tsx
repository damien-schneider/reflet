"use client";

import { cn } from "@ctrl-ui/react/lib/cn";
import { Text } from "@ctrl-ui/react/ui/typography";
import {
  ArrowUUpLeft,
  CheckCircle,
  MinusCircle,
  Timer,
} from "@phosphor-icons/react";
import { RelativeAge } from "@/components/list/relative-age";
import { RequestTitle } from "@/features/agents/components/work/request-title";
import {
  WorkRow,
  WorkSection,
} from "@/features/agents/components/work/work-section";
import type { FinishedWork } from "@/features/agents/lib/agent-work";
import { finishedLine } from "@/features/agents/lib/agent-work";
import { useProjectContext } from "@/features/project/components/project-context";

const KIND_ICONS = {
  closed: { className: "text-muted-foreground", icon: MinusCircle },
  expired: { className: "text-warning-text", icon: Timer },
  released: { className: "text-muted-foreground", icon: ArrowUUpLeft },
  shipped: { className: "text-success-text", icon: CheckCircle },
} as const;

export function ActivityPanel({ work }: { work: readonly FinishedWork[] }) {
  const { orgSlug } = useProjectContext();
  return (
    <WorkSection
      emptyLine="Nothing from agents this week. What they ship, close or drop shows here."
      isEmpty={work.length === 0}
      note="From agents, this week"
      title="Lately"
    >
      {work.map((item) => {
        const { className, icon: KindIcon } = KIND_ICONS[item.kind];
        return (
          <WorkRow
            className="flex gap-3 px-4 py-3"
            key={`${item.feedbackId}-${item.at}`}
          >
            <KindIcon
              aria-hidden="true"
              className={cn("mt-0.5 size-4 shrink-0", className)}
            />
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
              <RequestTitle
                feedbackId={item.feedbackId}
                orgSlug={orgSlug}
                title={item.title}
              />
              <Text
                as="p"
                className="text-pretty wrap-anywhere"
                size="caption"
                tone="muted"
              >
                {finishedLine(item)}
              </Text>
            </div>
            <RelativeAge at={item.at} size="caption" />
          </WorkRow>
        );
      })}
    </WorkSection>
  );
}
