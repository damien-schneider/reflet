"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { Textarea } from "@ctrl-ui/react/ui/textarea";
import { Toggle, ToggleGroup } from "@ctrl-ui/react/ui/toggle";
import { Text } from "@ctrl-ui/react/ui/typography";
import { api } from "@reflet/backend/convex/_generated/api";
import { useMutation } from "convex/react";
import { useState } from "react";
import { Notice } from "@/components/state/notice";
import type { IncidentStage } from "@/components/status/incident/incident-format";
import {
  INCIDENT_STAGES,
  STAGE_LABEL,
} from "@/components/status/incident/incident-format";
import { useKeptDraft } from "@/features/status/hooks/use-kept-draft";
import type { Audience } from "@/features/status/lib/health/audience-words";
import { consequenceWords } from "@/features/status/lib/health/audience-words";
import type { Incident } from "@/features/status/lib/health/health-types";
import { convexErrorMessage } from "@/lib/convex-error-message";
import { submitOnModEnter } from "@/lib/mod-enter";
import { submitWith } from "@/lib/submit-with";
import { withPending } from "@/lib/with-pending";
import type { UpdateDraft } from "@/store/status-drafts";
import { updateDraftsAtom } from "@/store/status-drafts";

const ALL_CLEAR = "Everything is back to normal.";
const NO_UPDATE: UpdateDraft = { isPicked: false, message: "", stage: null };

const PLACEHOLDER: Record<IncidentStage, string> = {
  identified: "We found the cause and are working on a fix.",
  investigating: "We’re still looking into it.",
  monitoring: "The fix is out. We’re watching that it holds.",
  resolved: ALL_CLEAR,
};

/** Stages only move forward, one at a time, unless someone picks another. */
const nextStage = (stage: IncidentStage): IncidentStage =>
  INCIDENT_STAGES[INCIDENT_STAGES.indexOf(stage) + 1] ?? "resolved";

/** Channels hear about the start and the end; followers about every step. */
const audienceOf = (
  audience: Audience,
  incident: Incident,
  stage: IncidentStage
): Audience => {
  const isEnd = stage === "resolved";
  const wasTold = incident.subscribersNotifiedAt !== undefined;
  return {
    ...audience,
    channels: isEnd ? audience.channels : [],
    followers:
      isEnd && !wasTold ? { count: 0, isCapped: false } : audience.followers,
  };
};

interface UpdateFormProps {
  audience: Audience;
  incident: Incident;
}

function useUpdateForm({ audience, incident }: UpdateFormProps) {
  const postUpdate = useMutation(api.status.incidents.postIncidentUpdate);
  const { change, draft, forget } = useKeptDraft({
    draftsAtom: updateDraftsAtom,
    id: incident._id,
    start: () => NO_UPDATE,
  });
  const [error, setError] = useState<string | null>(null);
  const [isPending, setIsPending] = useState(false);

  const { message } = draft;
  const stage = draft.stage ?? nextStage(incident.status);

  const pickStage = (next: IncidentStage) => {
    const untouched = message.trim() === "" || message === ALL_CLEAR;
    const suggested = next === "resolved" ? ALL_CLEAR : "";
    change({
      isPicked: true,
      message: untouched ? suggested : message,
      stage: next,
    });
  };

  /**
   * Words are written for the stage that shows, wherever others move it. An
   * empty form follows the incident again, unless somebody picked the stage.
   */
  const setMessage = (next: string) =>
    change({
      message: next,
      stage: draft.isPicked || next.trim() !== "" ? stage : null,
    });

  const submit = () => {
    if (message.trim() === "" || isPending) {
      return;
    }
    withPending(setIsPending, async () => {
      try {
        await postUpdate({
          incidentId: incident._id,
          message: message.trim(),
          status: stage,
        });
        forget();
        setError(null);
      } catch (failure) {
        setError(
          convexErrorMessage(
            failure,
            "Couldn’t post the update. Your text is still here. Try again."
          )
        );
      }
    });
  };

  return {
    audience: audienceOf(audience, incident, stage),
    error,
    isPending,
    message,
    pickStage,
    setMessage,
    stage,
    submit,
  };
}

/** The next dot on the timeline, still hollow: one field and one button. */
export function UpdateForm(props: UpdateFormProps) {
  const form = useUpdateForm(props);
  const { title } = props.incident;
  return (
    <form
      className="flex max-w-xl flex-col gap-2.5"
      onSubmit={submitWith(form.submit)}
    >
      <ToggleGroup
        aria-label={`Where ${title} stands now`}
        className="-ms-1 flex-wrap"
        onValueChange={([next]: IncidentStage[]) => {
          if (next) {
            form.pickStage(next);
          }
        }}
        value={[form.stage]}
      >
        {INCIDENT_STAGES.map((stage) => (
          <Toggle
            className="[--cui-button-active-background:var(--selected)] [--cui-button-foreground:var(--muted-foreground)]"
            key={stage}
            size="xs"
            value={stage}
            variant="ghost"
          >
            {STAGE_LABEL[stage]}
          </Toggle>
        ))}
      </ToggleGroup>
      <Textarea
        aria-label={`Update on ${title}`}
        onChange={(event) => form.setMessage(event.target.value)}
        onKeyDown={submitOnModEnter}
        placeholder={PLACEHOLDER[form.stage]}
        rows={2}
        value={form.message}
      />
      {form.error ? <Notice tone="error">{form.error}</Notice> : null}
      <div className="flex flex-wrap items-center justify-end gap-3">
        <Text as="p" className="min-w-40 flex-1" size="label" tone="muted">
          {consequenceWords(form.audience)}
        </Text>
        <Button
          disabled={form.message.trim() === "" || form.isPending}
          focusableWhenDisabled
          type="submit"
          variant="surface"
        >
          {form.stage === "resolved" ? "Post and resolve" : "Post update"}
        </Button>
      </div>
    </form>
  );
}
