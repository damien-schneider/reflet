"use client";

import { api } from "@reflet/backend/convex/_generated/api";
import type { TeamOriginProblem } from "@reflet/backend/convex/team_access/origin";
import { TEAM_ORIGIN_PROBLEM_MESSAGES } from "@reflet/backend/convex/team_access/origin";
import { useConvexAuth, useQuery } from "convex/react";
import { useSyncExternalStore } from "react";
import {
  ConsentActions,
  ConsentProgress,
  ConsentSignIn,
} from "@/features/devtools-connect/consent-parts";
import { OutsidePage } from "@/features/organizations/components/invitation/outside-page";
import { readOpener } from "./team-access-delivery";
import type { TeamAccessRequest } from "./team-access-request";
import {
  teamAccessRequestSchema,
  teamAccessReturnPath,
} from "./team-access-request";
import { useConsentDecision } from "./use-consent-decision";

const ORIGIN_PROBLEM_TITLES = {
  invalid: "This link doesn’t work",
  no_allowed_domains: "Team tools are off for this app",
  not_allowed: "Team tools are off for this app",
} as const satisfies Record<TeamOriginProblem, string>;

const subscribeToNothing = () => () => undefined;

function OriginProblem({ problem }: { problem: TeamOriginProblem }) {
  return (
    <OutsidePage
      description={TEAM_ORIGIN_PROBLEM_MESSAGES[problem]}
      title={ORIGIN_PROBLEM_TITLES[problem]}
    />
  );
}

interface ConsentTarget {
  organizationName: string;
  origin: string;
  request: TeamAccessRequest;
}

function AfterDecision({
  isSignedIn,
  target: { origin, request },
}: {
  isSignedIn: boolean;
  target: ConsentTarget;
}) {
  const { host } = new URL(origin);
  const next = request.returnTo
    ? `Taking you back to ${host}…`
    : "You can close this window.";
  return isSignedIn ? (
    <OutsidePage
      description={`You’re signed in on ${host}. ${next}`}
      title="Signed in"
    />
  ) : (
    <OutsidePage
      description={`Team tools stay signed out. ${next}`}
      title="Nothing was shared"
    />
  );
}

function ConsentView(target: ConsentTarget) {
  const { allow, cancel, error, phase } = useConsentDecision(target);
  const user = useQuery(api.auth.queries.getCurrentUser);
  const hasOpener = useSyncExternalStore(
    subscribeToNothing,
    () => readOpener() !== null,
    () => true
  );
  const canReachApp = target.request.returnTo !== null || hasOpener;
  const userLabel = user?.name || user?.email;

  if (phase === "noOpener" || !canReachApp) {
    return (
      <OutsidePage
        description="Use Sign in with Reflet in your app’s team tools. This page can’t reach your app on its own."
        title="Open this from your app"
      />
    );
  }
  if (phase === "signedIn" || phase === "cancelled") {
    return <AfterDecision isSignedIn={phase === "signedIn"} target={target} />;
  }
  return (
    <OutsidePage
      description={
        <>
          On <strong>{target.origin}</strong>, for{" "}
          <strong>{target.organizationName}</strong>. You can record sessions
          there {userLabel ? `as ${userLabel}` : "under your name"}. The people
          who use the app don’t see any of it.
        </>
      }
      title="Use Reflet team tools?"
    >
      <ConsentActions
        allowLabel="Allow"
        busyLabel="Allowing…"
        error={error}
        isBusy={phase === "approving"}
        onAllow={allow}
        onCancel={cancel}
      />
    </OutsidePage>
  );
}

function TeamAccessTarget({ request }: { request: TeamAccessRequest }) {
  const target = useQuery(api.team_access.connect.getTarget, {
    origin: request.origin,
    publicKey: request.publicKey,
  });

  if (target === undefined) {
    return <ConsentProgress label="Checking the app…" />;
  }
  if (target === null) {
    return (
      <OutsidePage
        description="The key in this app isn’t active on Reflet. Ask the people who build the app to check it."
        title="Team tools can’t start"
      />
    );
  }
  if (!target.isMember) {
    return (
      <OutsidePage
        description={`You’re not a member of ${target.organizationName} on Reflet. Ask an admin to invite you, or sign in with another account.`}
        title="For members only"
      />
    );
  }
  if (target.originProblem) {
    return <OriginProblem problem={target.originProblem} />;
  }
  return (
    <ConsentView
      organizationName={target.organizationName}
      origin={target.origin}
      request={request}
    />
  );
}

function TeamAccessGate({ request }: { request: TeamAccessRequest }) {
  const { isAuthenticated, isLoading } = useConvexAuth();
  if (isLoading) {
    return <ConsentProgress label="Checking who is signed in…" />;
  }
  if (!isAuthenticated) {
    return (
      <ConsentSignIn
        description="Sign in to Reflet to use them in your app."
        returnPath={teamAccessReturnPath(request)}
        title="Reflet team tools"
      />
    );
  }
  return <TeamAccessTarget request={request} />;
}

export function TeamAccessConsent({
  searchParams,
}: {
  searchParams: Record<string, string | string[] | undefined>;
}) {
  const { data: request } = teamAccessRequestSchema.safeParse(searchParams);
  return request ? (
    <TeamAccessGate request={request} />
  ) : (
    <OriginProblem problem="invalid" />
  );
}
