"use client";

import { api } from "@reflet/backend/convex/_generated/api";
import { useAction, useQuery } from "convex/react";
import { useState } from "react";
import { OutsidePage } from "@/features/organizations/components/invitation/outside-page";
import { convexErrorMessage } from "@/lib/convex-error-message";
import type { ConnectClient } from "./connect-devtools-copy";
import { CONNECT_COPY } from "./connect-devtools-copy";
import type { ConnectLink, ConnectRequest } from "./connect-request";
import {
  connectClientOf,
  connectReturnPath,
  parseConnectLink,
} from "./connect-request";
import {
  ConsentActions,
  ConsentProgress,
  ConsentSignIn,
} from "./consent-parts";

const NOT_MEMBER =
  "You’re not a member of the workspace this key belongs to. Ask an admin to invite you.";

type ConsentPhase = "approving" | "cancelled" | "idle" | "redirecting";

function ConnectNotice({
  client,
  message,
}: {
  client: ConnectClient;
  message: string;
}) {
  return (
    <OutsidePage description={message} title={CONNECT_COPY[client].title} />
  );
}

/** Hands the one-time code to the address that asked, and nowhere else. */
function useApproveConnect(request: ConnectRequest) {
  const approve = useAction(api.devtools.connect.approve);
  const [phase, setPhase] = useState<ConsentPhase>("idle");
  const [error, setError] = useState<string | null>(null);

  const allow = async () => {
    setPhase("approving");
    setError(null);
    try {
      const { code } = await approve({
        codeChallenge: request.codeChallenge,
        publicKey: request.publicKey,
        redirectUri: request.redirectUri,
      });
      const callbackUrl = new URL(request.redirectUri);
      callbackUrl.searchParams.set("code", code);
      callbackUrl.searchParams.set("state", request.state);
      setPhase("redirecting");
      window.location.assign(callbackUrl);
    } catch (reason) {
      setError(
        convexErrorMessage(reason, CONNECT_COPY[request.client].approveFailed)
      );
      setPhase("idle");
    }
  };

  return { allow, cancel: () => setPhase("cancelled"), error, phase };
}

function ConsentView({
  organizationName,
  request,
}: {
  organizationName: string;
  request: ConnectRequest;
}) {
  const { allow, cancel, error, phase } = useApproveConnect(request);
  const copy = CONNECT_COPY[request.client];

  if (phase === "cancelled") {
    return (
      <ConnectNotice
        client={request.client}
        message="Nothing was connected. You can close this tab."
      />
    );
  }
  if (phase === "redirecting") {
    return <ConsentProgress label={copy.redirecting} />;
  }
  return (
    <OutsidePage
      description={copy.consent({
        organizationName,
        serverOrigin: request.serverOrigin,
      })}
      title={copy.title}
    >
      <ConsentActions
        allowLabel={copy.approveLabel}
        busyLabel={copy.approvingLabel}
        error={error}
        isBusy={phase === "approving"}
        onAllow={allow}
        onCancel={cancel}
      />
    </OutsidePage>
  );
}

function ConnectTarget({ request }: { request: ConnectRequest }) {
  const target = useQuery(api.devtools.connect.getConnectTarget, {
    publicKey: request.publicKey,
  });
  const copy = CONNECT_COPY[request.client];

  if (!target) {
    return <ConsentProgress label="Checking the key…" />;
  }
  if (target.kind === "signedOut") {
    return (
      <ConsentSignIn
        description={copy.signIn}
        returnPath={connectReturnPath(request)}
        title={copy.title}
      />
    );
  }
  if (target.kind !== "ready") {
    return (
      <ConnectNotice
        client={request.client}
        message={target.kind === "notMember" ? NOT_MEMBER : copy.unknownKey}
      />
    );
  }
  return (
    <ConsentView organizationName={target.organizationName} request={request} />
  );
}

export function ConnectDevtoolsContent(link: ConnectLink) {
  const request = parseConnectLink(link);
  if (!request) {
    const client = connectClientOf(link);
    return (
      <ConnectNotice
        client={client}
        message={CONNECT_COPY[client].invalidLink}
      />
    );
  }
  return <ConnectTarget request={request} />;
}
