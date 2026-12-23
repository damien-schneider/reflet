"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { ResponsiveDialogBody } from "@ctrl-ui/react/ui/responsive-dialog";
import { Plus } from "@phosphor-icons/react";
import { useState } from "react";
import { FormDialog } from "@/components/ui/form/form-dialog";
import { StartSurvey } from "@/features/surveys/components/create/start-survey";
import type { CreateSurveyOptions } from "@/features/surveys/hooks/survey/use-create-survey";

export function NewSurveyDialog(props: Omit<CreateSurveyOptions, "isOpen">) {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <>
      <Button
        aria-haspopup="dialog"
        onClick={() => setIsOpen(true)}
        variant="solid"
      >
        <Plus aria-hidden="true" />
        New survey
      </Button>
      <FormDialog
        description="It opens as a draft. Nobody sees it until you publish it."
        isWide
        onOpenChange={setIsOpen}
        open={isOpen}
        title="New survey"
      >
        <ResponsiveDialogBody>
          <StartSurvey {...props} isOpen={isOpen} />
        </ResponsiveDialogBody>
      </FormDialog>
    </>
  );
}
