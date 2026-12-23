"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { ResponsiveDialogBody } from "@ctrl-ui/react/ui/responsive-dialog";
import { useState } from "react";
import { FormDialog } from "@/components/ui/form/form-dialog";
import { HostedLink } from "@/features/surveys/components/share/hosted-link";
import { InAppInstall } from "@/features/surveys/components/share/in-app-install";
import type { FlowSurvey } from "@/features/surveys/lib/flow/model";

interface ShareDialogProps {
  onOpenChange: (open: boolean) => void;
  open: boolean;
  survey: FlowSurvey;
}

/** The two ways to put a survey in front of people. */
export function ShareDialog({ survey, ...dialog }: ShareDialogProps) {
  return (
    <FormDialog
      {...dialog}
      description="Send it to people, or let it show up in your product."
      isWide
      title="Share this survey"
    >
      <ResponsiveDialogBody className="flex flex-col gap-8">
        <HostedLink survey={survey} />
        <InAppInstall survey={survey} />
      </ResponsiveDialogBody>
    </FormDialog>
  );
}

export function ShareButton({ survey }: Pick<ShareDialogProps, "survey">) {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <>
      <Button
        aria-haspopup="dialog"
        onClick={() => setIsOpen(true)}
        variant="surface"
      >
        Share
      </Button>
      <ShareDialog onOpenChange={setIsOpen} open={isOpen} survey={survey} />
    </>
  );
}
