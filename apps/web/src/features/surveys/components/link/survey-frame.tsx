import {
  Progress,
  ProgressIndicator,
  ProgressTrack,
} from "@ctrl-ui/react/ui/progress";
import type { ReactNode } from "react";
import { PortalFrame } from "@/features/portal/shell/frame/portal-frame";
import { SoloShell } from "@/features/portal/shell/solo-shell";
import type { LinkPage } from "@/features/surveys/lib/respond/link-types";

interface SurveyFrameProps {
  children: ReactNode;
  organization?: LinkPage["organization"];
  /** From 0 to 1. Left out where there is nothing to get through. */
  progress?: number;
}

/** Whose survey it is, how far along it is, and one thing to look at. */
export function SurveyFrame({
  children,
  organization,
  progress,
}: SurveyFrameProps) {
  return (
    <SoloShell
      href={
        organization?.isPublic && progress === undefined
          ? `/${organization.slug}`
          : undefined
      }
      look={organization}
      org={organization}
    >
      <PortalFrame
        className="flex flex-1 flex-col pb-8 md:pb-24"
        width="column"
      >
        {progress === undefined ? (
          <div className="h-1" />
        ) : (
          <Progress aria-label="Survey progress" value={progress * 100}>
            <ProgressTrack className="[--cui-range-track-size:0.25rem]">
              <ProgressIndicator />
            </ProgressTrack>
          </Progress>
        )}
        <div className="flex flex-1 flex-col pt-8 md:pt-[11vh]">{children}</div>
      </PortalFrame>
    </SoloShell>
  );
}
