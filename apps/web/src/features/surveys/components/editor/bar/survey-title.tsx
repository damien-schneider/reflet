"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { Input } from "@ctrl-ui/react/ui/input";
import { toast } from "@ctrl-ui/react/ui/toast";
import { api } from "@reflet/backend/convex/_generated/api";
import { useMutation } from "convex/react";
import type { KeyboardEvent } from "react";
import { useRef, useState } from "react";
import type { FlowSurvey } from "@/features/surveys/lib/flow/model";
import { convexErrorMessage } from "@/lib/convex-error-message";
import { takeFocus } from "@/lib/take-focus";

/**
 * Between the way back and the buttons of a phone is room for ten letters. The
 * field lies over the whole bar until the name is written.
 */
const WHOLE_BAR_ON_PHONE =
  "flex min-w-0 max-md:bg-background max-md:absolute max-md:inset-0 max-md:z-(--z-sticky) max-md:items-center max-md:px-3";

const useRenameSurvey = ({ _id: surveyId }: FlowSurvey) => {
  const update = useMutation(api.surveys.mutations.update).withOptimisticUpdate(
    (store, { title }) => {
      const survey = store.getQuery(api.surveys.queries.get, { surveyId });
      if (survey && title) {
        store.setQuery(
          api.surveys.queries.get,
          { surveyId },
          { ...survey, title }
        );
      }
    }
  );
  return async (title: string) => {
    try {
      await update({ surveyId, title });
    } catch (error) {
      toast.error(
        convexErrorMessage(error, "Couldn’t rename the survey. Try again.")
      );
    }
  };
};

/** The name of the survey, renamed where it is written. */
export function SurveyTitle({ survey }: { survey: FlowSurvey }) {
  const rename = useRenameSurvey(survey);
  const [draft, setDraft] = useState<string | null>(null);
  /** Enter and Escape take the field away, so the focus goes to the button. */
  const isDoneByKey = useRef(false);
  const title = survey.title.trim() || "Untitled survey";

  const save = () => {
    const next = draft?.trim();
    if (next && next !== survey.title) {
      rename(next);
    }
    setDraft(null);
  };
  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter" && !event.nativeEvent.isComposing) {
      // Or the same press of Enter would open the field again.
      event.preventDefault();
      isDoneByKey.current = true;
      save();
    } else if (event.key === "Escape") {
      isDoneByKey.current = true;
      setDraft(null);
    }
  };

  if (draft !== null) {
    return (
      <div className={WHOLE_BAR_ON_PHONE}>
        <Input
          aria-label="Survey name"
          className="w-72 max-w-full max-md:w-full"
          onBlur={save}
          onChange={(event) => setDraft(event.target.value)}
          onFocus={(event) => event.target.select()}
          onKeyDown={handleKeyDown}
          ref={takeFocus}
          value={draft}
        />
      </div>
    );
  }
  return (
    <Button
      aria-label={`Rename “${title}”`}
      className="max-w-full min-w-0"
      onClick={() => setDraft(survey.title)}
      ref={(button) => {
        if (button && isDoneByKey.current) {
          isDoneByKey.current = false;
          button.focus();
        }
      }}
      title={title}
      variant="ghost"
    >
      <span className="truncate">{title}</span>
    </Button>
  );
}
