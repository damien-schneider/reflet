"use client";

import { api } from "@reflet/backend/convex/_generated/api";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { useMutation, useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { useEffect, useState } from "react";

type ApiKey = FunctionReturnType<
  typeof api.feedback.api_admin.getApiKeys
>[number];

export type InstallKey =
  | { apiKey: ApiKey; state: "off" | "ready" }
  | { apiKey?: undefined; state: "failed" }
  | { apiKey?: undefined; state: "loading" }
  | { apiKey?: undefined; state: "member" };

/** The key a site uses. One made for a terminal is the last choice. */
const pickKey = (keys: readonly ApiKey[]): ApiKey | undefined =>
  keys.find((key) => key.isActive && key.source !== "cli") ??
  keys.find((key) => key.isActive) ??
  keys[0];

/** The public key to install with. A workspace without one gets it here. */
export function useInstallKey({
  isAdmin,
  organizationId,
}: {
  isAdmin: boolean;
  organizationId: Id<"organizations">;
}): InstallKey {
  const keys = useQuery(api.feedback.api_admin.getApiKeys, { organizationId });
  const ensurePublicKey = useMutation(api.feedback.api_admin.ensurePublicKey);
  const [hasFailed, setHasFailed] = useState(false);
  const needsKey = isAdmin && keys?.length === 0 && !hasFailed;

  useEffect(() => {
    if (needsKey) {
      ensurePublicKey({ organizationId }).catch(() => setHasFailed(true));
    }
  }, [ensurePublicKey, needsKey, organizationId]);

  if (!isAdmin) {
    return { state: "member" };
  }
  const apiKey = keys && pickKey(keys);
  if (apiKey) {
    return { apiKey, state: apiKey.isActive ? "ready" : "off" };
  }
  return { state: hasFailed ? "failed" : "loading" };
}
