"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import {
  ResponsiveDialog,
  ResponsiveDialogBody,
  ResponsiveDialogContent,
  ResponsiveDialogDescription,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
  ResponsiveDialogTrigger,
} from "@ctrl-ui/react/ui/responsive-dialog";
import { Plus } from "@phosphor-icons/react";
import type { StartSurveyProps } from "@/features/surveys/components/create/start-survey";
import { StartSurvey } from "@/features/surveys/components/create/start-survey";

export function NewSurveyDialog(props: StartSurveyProps) {
  return (
    <ResponsiveDialog>
      <ResponsiveDialogTrigger render={<Button variant="solid" />}>
        <Plus aria-hidden="true" />
        New survey
      </ResponsiveDialogTrigger>
      <ResponsiveDialogContent dialogClassName="[--cui-popup-dialog-max-inline-size:40rem]">
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>New survey</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>
            It opens as a draft. Nobody sees it until you publish it.
          </ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <ResponsiveDialogBody>
          <StartSurvey {...props} />
        </ResponsiveDialogBody>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  );
}
