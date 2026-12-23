"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { Skeleton } from "@ctrl-ui/react/ui/skeleton";
import { toast } from "@ctrl-ui/react/ui/toast";
import { api } from "@reflet/backend/convex/_generated/api";
import type { MemberOrganization } from "@reflet/backend/convex/organizations/queries";
import { useMutation, useQuery } from "convex/react";
import { redirect, useRouter } from "next/navigation";
import { useState } from "react";
import { Page } from "@/components/page/page-frame";
import { useSignedInPerson } from "@/features/dashboard/hooks/use-signed-in-person";
import { SetupChecklist } from "@/features/onboarding/components/checklist/setup-checklist";
import { PortalSketch } from "@/features/onboarding/components/portal-sketch";
import { WelcomeDialog } from "@/features/onboarding/components/welcome/welcome-dialog";
import type { Setup } from "@/features/onboarding/lib/setup-steps";
import {
  currentStepId,
  setupSteps,
} from "@/features/onboarding/lib/setup-steps";
import { useActiveOrganization } from "@/features/organizations/hooks/use-active-organization";
import { isWorkspaceAdmin } from "@/features/organizations/lib/workspace-role";
import { useLeaveSignal } from "@/hooks/use-leave-signal";
import { convexErrorMessage } from "@/lib/convex-error-message";
import { personFirstName } from "@/lib/person";
import { withPending } from "@/lib/with-pending";

function StartLoading() {
  return (
    <div aria-busy="true" className="flex w-full max-w-120 flex-col gap-6">
      <p className="sr-only" role="status">
        Loading what is left to set up…
      </p>
      <Skeleton className="h-7 w-44" />
      <Skeleton className="h-5 w-64" />
      <Skeleton className="h-5 w-72" />
      <Skeleton className="h-5 w-52" />
    </div>
  );
}

const isSetUp = ({ steps }: Setup): boolean =>
  currentStepId(setupSteps(steps)) === undefined;

/** Puts Getting started away for the whole workspace. */
function PutAwayButton({
  isComplete,
  org,
}: {
  isComplete: boolean;
  org: MemberOrganization;
}) {
  const router = useRouter();
  const dismiss = useMutation(api.organizations.first_visit.dismissChecklist);
  const leaveSignal = useLeaveSignal();
  const [isPending, setIsPending] = useState(false);

  const putAway = () =>
    withPending(setIsPending, async () => {
      const signal = leaveSignal();
      try {
        await dismiss({ organizationId: org._id });
        if (!signal.aborted) {
          router.push(`/dashboard/${org.slug}`);
        }
      } catch (error) {
        toast.error(
          convexErrorMessage(error, "Couldn’t hide the checklist. Try again.")
        );
      }
    });

  return (
    <Button
      disabled={isPending}
      focusableWhenDisabled
      onClick={putAway}
      variant={isComplete ? "solid" : "ghost"}
    >
      {isComplete ? "Done, go to requests" : "I’ll find my own way"}
    </Button>
  );
}

function StartContent({
  org,
  setup,
}: {
  org: MemberOrganization;
  setup: Setup;
}) {
  return (
    <div className="flex items-start gap-12">
      <SetupChecklist facts={setup.steps} org={org} />
      <div className="flex min-w-0 flex-1 max-lg:hidden">
        <PortalSketch firstRequest={setup.steps.firstRequest} org={org} />
      </div>
      <WelcomeDialog isOpen={setup.showWelcome} org={org} />
    </div>
  );
}

/** Where a new workspace opens: one question, then a first request of your own. */
export function StartPage({ slug }: { slug: string }) {
  const { activeOrganization: org } = useActiveOrganization(slug);
  const isAdmin = isWorkspaceAdmin(org?.role);
  const setup = useQuery(
    api.organizations.first_visit.getSetup,
    org && isAdmin ? { organizationId: org._id } : "skip"
  );
  const firstName = personFirstName(useSignedInPerson());

  if (org && !isAdmin) {
    redirect(`/dashboard/${slug}`);
  }

  return (
    <Page
      actions={
        org && setup?.showChecklist ? (
          <PutAwayButton isComplete={isSetUp(setup)} org={org} />
        ) : null
      }
      title={firstName ? `Welcome, ${firstName}` : "Welcome"}
    >
      {org && setup ? (
        <StartContent org={org} setup={setup} />
      ) : (
        <StartLoading />
      )}
    </Page>
  );
}
