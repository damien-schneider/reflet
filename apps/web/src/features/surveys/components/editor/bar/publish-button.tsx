"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { useState } from "react";
import type { BeforeLive } from "@/features/surveys/hooks/survey/use-survey-actions";
import { useSurveyActions } from "@/features/surveys/hooks/survey/use-survey-actions";
import type { FlowSurvey } from "@/features/surveys/lib/flow/model";
import { withPending } from "@/lib/with-pending";

interface PublishButtonProps {
  beforeLive: BeforeLive;
  /** Something has to be fixed first; what, is written beside the button. */
  isBlocked: boolean;
  orgSlug: string;
  survey: FlowSurvey;
}

export function PublishButton({
  beforeLive,
  isBlocked,
  orgSlug,
  survey,
}: PublishButtonProps) {
  const { changeStatus } = useSurveyActions(orgSlug, beforeLive);
  const [isPending, setIsPending] = useState(false);
  if (survey.status !== "draft" && survey.status !== "paused") {
    return null;
  }
  const publish = () =>
    withPending(setIsPending, async () => {
      await changeStatus(survey, "active");
    });

  return (
    <Button
      disabled={isBlocked || isPending}
      focusableWhenDisabled
      onClick={publish}
      variant="solid"
    >
      {survey.status === "draft" ? "Publish" : "Resume"}
    </Button>
  );
}
