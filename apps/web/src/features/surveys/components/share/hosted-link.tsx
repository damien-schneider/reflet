"use client";

import { ButtonLink } from "@ctrl-ui/react/ui/button";
import { Label } from "@ctrl-ui/react/ui/label";
import { Switch } from "@ctrl-ui/react/ui/switch";
import { toast } from "@ctrl-ui/react/ui/toast";
import { Text } from "@ctrl-ui/react/ui/typography";
import { ArrowSquareOut } from "@phosphor-icons/react";
import { api } from "@reflet/backend/convex/_generated/api";
import { useMutation } from "convex/react";
import { useId, useState } from "react";
import { CommandRow } from "@/components/developer/command-row";
import { useSurveyUrl } from "@/features/surveys/hooks/survey/use-survey-url";
import type { FlowSurvey } from "@/features/surveys/lib/flow/model";
import { convexErrorMessage } from "@/lib/convex-error-message";
import { withPending } from "@/lib/with-pending";

/** The page anyone can answer on, and the switch that opens it. */
export function HostedLink({ survey }: { survey: FlowSurvey }) {
  const updateSurvey = useMutation(api.surveys.mutations.update);
  const [isSaving, setIsSaving] = useState(false);
  const switchId = useId();
  const url = useSurveyUrl(survey._id);

  const toggleLink = (linkEnabled: boolean) =>
    withPending(setIsSaving, async () => {
      try {
        await updateSurvey({ linkEnabled, surveyId: survey._id });
      } catch (error) {
        toast.error(
          convexErrorMessage(error, "Couldn’t change the link. Try again.")
        );
      }
    });

  return (
    <section className="flex flex-col gap-3">
      <div className="flex items-start justify-between gap-4">
        <div className="flex min-w-0 flex-col gap-0.5">
          <Label htmlFor={switchId}>Send a link</Label>
          <Text as="p" className="text-pretty" size="label" tone="muted">
            Anyone who has it can answer. Nothing to install.
          </Text>
        </div>
        <Switch
          checked={survey.linkEnabled}
          disabled={isSaving || !survey.canEdit}
          id={switchId}
          onCheckedChange={toggleLink}
        />
      </div>
      {survey.linkEnabled ? (
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-1">
            <CommandRow
              className="min-w-0 flex-1"
              command={url}
              copyLabel="Copy link"
            />
            <ButtonLink
              aria-label="Open the survey page in a new tab"
              href={url}
              iconOnly
              rel="noopener"
              target="_blank"
              variant="ghost"
            >
              <ArrowSquareOut aria-hidden="true" />
            </ButtonLink>
          </div>
          {survey.status === "active" ? null : (
            <Text as="p" className="text-pretty" size="label" tone="warning">
              The survey is not live, so the page says it isn’t taking answers.
            </Text>
          )}
        </div>
      ) : null}
    </section>
  );
}
