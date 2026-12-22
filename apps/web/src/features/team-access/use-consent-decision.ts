"use client";

import { api } from "@reflet/backend/convex/_generated/api";
import { useAction } from "convex/react";
import { useState } from "react";
import { convexErrorMessage } from "@/lib/convex-error-message";
import type { TeamAccessOutcome } from "./team-access-delivery";
import { deliverTeamAccess } from "./team-access-delivery";
import type { TeamAccessRequest } from "./team-access-request";

export type ConsentPhase =
  "approving" | "cancelled" | "idle" | "noOpener" | "signedIn";

interface ConsentInput {
  /** The origin the server checked, not the one in the address. */
  origin: string;
  request: TeamAccessRequest;
}

export function useConsentDecision({ origin, request }: ConsentInput) {
  const approve = useAction(api.team_access.connect.approve);
  const [phase, setPhase] = useState<ConsentPhase>("idle");
  const [error, setError] = useState<string | null>(null);
  const deliver = (outcome: TeamAccessOutcome) =>
    deliverTeamAccess(
      { origin, returnTo: request.returnTo, state: request.state },
      outcome
    );

  const allow = async () => {
    setPhase("approving");
    setError(null);
    try {
      const { code } = await approve({
        codeChallenge: request.codeChallenge,
        origin,
        publicKey: request.publicKey,
      });
      setPhase(deliver({ code }) === "unreachable" ? "noOpener" : "signedIn");
    } catch (reason) {
      setError(convexErrorMessage(reason, "Couldn’t sign you in. Try again."));
      setPhase("idle");
    }
  };

  const cancel = () => {
    deliver({ error: "cancelled" });
    setPhase("cancelled");
  };

  return { allow, cancel, error, phase };
}
