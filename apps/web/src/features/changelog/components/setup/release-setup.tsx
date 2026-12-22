"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import {
  Sheet,
  SheetBody,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@ctrl-ui/react/ui/sheet";
import { Heading } from "@ctrl-ui/react/ui/typography";
import { api } from "@reflet/backend/convex/_generated/api";
import { useQuery } from "convex/react";
import { useEffect, useRef } from "react";
import { RepositoryStep } from "@/features/changelog/components/setup/repository-step";
import { SetupDetails } from "@/features/changelog/components/setup/setup-details";
import { StartStep } from "@/features/changelog/components/setup/start-step";
import type { ChangelogSettings } from "@/features/changelog/hooks/settings/use-changelog-settings";
import { useReleaseSetup } from "@/features/changelog/hooks/setup/use-release-setup";
import { SetupProblem } from "@/features/github/components/sync/setup-problem";
import { useReleaseSync } from "@/features/github/hooks/use-release-sync";
import { useProjectContext } from "@/features/project/components/project-context";

interface SetupStepsProps {
  onDone: () => void;
  onSave: (settings: ChangelogSettings) => Promise<boolean>;
  settings: ChangelogSettings | undefined;
}

/** Takes the focus with it, so the keyboard starts at the top of each step. */
function StepHeading({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => ref.current?.focus(), []);
  return (
    <div className="outline-none" ref={ref} tabIndex={-1}>
      <Heading className="text-pretty" level={3} size="heading-2">
        {children}
      </Heading>
    </div>
  );
}

function SetupSteps({ onDone, onSave, settings }: SetupStepsProps) {
  const { organizationId } = useProjectContext();
  const connection = useQuery(api.integrations.github.queries.getConnection, {
    organizationId,
  });
  const repository = connection?.repositoryFullName;
  const sync = useReleaseSync({
    hasWebhook: Boolean(connection?.webhookId),
    organizationId,
  });
  const setup = useReleaseSetup({
    bringIn: repository ? sync.setAutomatic : undefined,
    onDone,
    onSave,
    settings,
  });
  const { plan, step } = setup;
  const isConnected = connection === undefined || Boolean(repository);
  // Until then the way to GitHub is the button that stands out.
  const isWaiting =
    step?.id === "start" && plan.start !== "by_hand" && !isConnected;

  return (
    <>
      <SheetBody className="gap-6">
        <StepHeading key={step?.id}>{step?.title}</StepHeading>
        {step?.id === "start" ? (
          <StartStep
            isWaiting={isWaiting}
            onChange={setup.choose}
            value={plan.start}
          />
        ) : null}
        {step?.id === "details" ? (
          <SetupDetails
            hasRepository={Boolean(repository)}
            onBringsInChange={(bringsIn) => setup.change({ bringsIn })}
            onSettingsChange={setup.changeSettings}
            plan={plan}
          />
        ) : null}
        {step?.id === "repository" ? (
          <RepositoryStep
            branch={
              plan.settings.targetBranch ??
              connection?.repositoryDefaultBranch ??
              "main"
            }
            repository={repository ?? "your repository"}
          />
        ) : null}
        {sync.setupError ? <SetupProblem error={sync.setupError} /> : null}
      </SheetBody>
      <SheetFooter className="flex-row items-center justify-between sm:justify-between">
        <Button
          className={setup.back ? undefined : "invisible"}
          onClick={setup.back}
          variant="ghost"
        >
          Back
        </Button>
        <Button
          disabled={setup.isSaving}
          focusableWhenDisabled
          onClick={setup.next}
          variant={isWaiting ? "surface" : "solid"}
        >
          {setup.isLast ? "Save" : "Continue"}
        </Button>
      </SheetFooter>
    </>
  );
}

interface ReleaseSetupProps extends Omit<SetupStepsProps, "onDone"> {
  onOpenChange: (isOpen: boolean) => void;
  open: boolean;
}

/** The first run: two or three questions, then everything is on the settings page. */
export function ReleaseSetup({
  onOpenChange,
  open,
  ...steps
}: ReleaseSetupProps) {
  return (
    <Sheet onOpenChange={onOpenChange} open={open}>
      <SheetContent className="sm:w-140 sm:max-w-140" side="right">
        <SheetHeader>
          <SheetTitle>Set up your releases</SheetTitle>
          <SheetDescription>
            You can change all of this later, on this page.
          </SheetDescription>
        </SheetHeader>
        <SetupSteps {...steps} onDone={() => onOpenChange(false)} />
      </SheetContent>
    </Sheet>
  );
}
