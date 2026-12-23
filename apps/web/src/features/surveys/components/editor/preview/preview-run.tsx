"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { Heading } from "@ctrl-ui/react/ui/typography";
import { ArrowCounterClockwise, X } from "@phosphor-icons/react";
import type { PublicSurvey } from "@reflet/survey-core";
import { useTheme } from "next-themes";
import { useState } from "react";
import {
  previewTransport,
  SurveyCard,
  useSurveySession,
} from "reflet-sdk/surveys";
import type { FlowSurvey } from "@/features/surveys/lib/flow/model";

const publicSurveyOf = (survey: FlowSurvey): PublicSurvey => ({
  _id: survey._id,
  description: survey.description,
  display: survey.display,
  endings: survey.endings,
  questions: survey.questions,
  title: survey.title,
  triggerConfig: survey.triggerConfig,
  triggerType: survey.triggerType,
});

/** Only what people see starts a run over; answers coming in do not. */
const signatureOf = ({ endings, questions }: PublicSurvey): string =>
  JSON.stringify([questions, endings]);

interface RunProps {
  onClose: () => void;
  survey: PublicSurvey;
}

function Run({ onClose, survey }: RunProps) {
  const [startedWith] = useState(survey);
  const session = useSurveySession(startedWith, {
    transport: previewTransport,
  });
  const { resolvedTheme } = useTheme();
  return (
    <SurveyCard
      onClose={onClose}
      session={session}
      theme={resolvedTheme === "dark" ? "dark" : "light"}
      variant="floating"
    />
  );
}

interface PreviewRunProps {
  onClose: () => void;
  survey: FlowSurvey;
}

/** The survey exactly as people meet it. Nothing you answer here is saved. */
export function PreviewRun({ onClose, survey }: PreviewRunProps) {
  const [runCount, setRunCount] = useState(0);
  const publicSurvey = publicSurveyOf(survey);
  return (
    <section aria-label="Preview" className="flex w-full flex-col gap-2">
      <div className="border-line bg-card flex items-center gap-1 rounded-lg border py-1 ps-3 pe-1">
        <div className="min-w-0 flex-1">
          <Heading level={2} size="heading-4">
            Preview
          </Heading>
        </div>
        <Button
          aria-label="Start the preview over"
          iconOnly
          onClick={() => setRunCount((count) => count + 1)}
          size="xs"
          variant="ghost"
        >
          <ArrowCounterClockwise aria-hidden="true" />
        </Button>
        <Button
          aria-label="Close the preview"
          iconOnly
          onClick={onClose}
          size="xs"
          variant="ghost"
        >
          <X aria-hidden="true" />
        </Button>
      </div>
      <Run
        key={`${runCount}:${signatureOf(publicSurvey)}`}
        onClose={onClose}
        survey={publicSurvey}
      />
    </section>
  );
}
