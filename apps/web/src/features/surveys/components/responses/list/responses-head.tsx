"use client";

import { Heading } from "@ctrl-ui/react/ui/typography";
import { TextMenu } from "@/components/list/text-menu";
import { ExportResponsesButton } from "@/features/surveys/components/responses/export-responses-button";
import type { FlowSurvey } from "@/features/surveys/lib/flow/model";
import type { ResponsesAddress } from "@/features/surveys/lib/responses/responses-address";
import {
  answerableQuestions,
  STATUS_CHOICES,
} from "@/features/surveys/lib/responses/responses-address";

const WHOLE_RESPONSES = "whole";

interface ResponsesHeadProps {
  address: ResponsesAddress;
  onShow: (change: Partial<ResponsesAddress>) => void;
  survey: FlowSurvey;
}

/** What to read: whole responses, or every answer to one question. */
export function ResponsesHead({ address, onShow, survey }: ResponsesHeadProps) {
  const questions = answerableQuestions(survey.questions);
  const numberOf = new Map(
    survey.questions.map(({ _id }, index) => [_id, index + 1])
  );
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex min-h-8 items-center justify-between gap-2">
        <Heading level={1} size="heading-3">
          {address.question ? "Answers" : "Responses"}
        </Heading>
        <ExportResponsesButton period="all" survey={survey} />
      </div>
      <div className="-mx-2 flex min-w-0 items-center justify-between gap-1">
        <TextMenu
          align="start"
          className="min-w-0"
          label="Show"
          onValueChange={(value) =>
            onShow({
              question: questions.find(({ _id }) => _id === value) ?? null,
            })
          }
          options={[
            { label: "Whole responses", value: WHOLE_RESPONSES },
            ...questions.map(({ _id, title }) => ({
              label: `${numberOf.get(_id)}. ${title.trim() || "Untitled step"}`,
              value: _id,
            })),
          ]}
          value={address.question?._id ?? WHOLE_RESPONSES}
        />
        {address.question ? null : (
          <TextMenu
            className="shrink-0"
            label="Who"
            onValueChange={(status) => onShow({ status })}
            options={STATUS_CHOICES}
            value={address.status}
          />
        )}
      </div>
    </div>
  );
}
