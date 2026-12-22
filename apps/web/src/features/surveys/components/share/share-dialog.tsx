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
import { HostedLink } from "@/features/surveys/components/share/hosted-link";
import { InAppInstall } from "@/features/surveys/components/share/in-app-install";
import type { FlowSurvey } from "@/features/surveys/lib/flow/model";

/** The two ways to put a survey in front of people. */
export function ShareDialog({ survey }: { survey: FlowSurvey }) {
  return (
    <ResponsiveDialog>
      <ResponsiveDialogTrigger render={<Button variant="surface" />}>
        Share
      </ResponsiveDialogTrigger>
      <ResponsiveDialogContent dialogClassName="[--cui-popup-dialog-max-inline-size:36rem]">
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>Share this survey</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>
            Send it to people, or let it show up in your product.
          </ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <ResponsiveDialogBody className="flex flex-col gap-8">
          <HostedLink survey={survey} />
          <InAppInstall survey={survey} />
        </ResponsiveDialogBody>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  );
}
