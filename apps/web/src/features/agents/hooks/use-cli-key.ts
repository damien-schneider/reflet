"use client";

import { toast } from "@ctrl-ui/react/ui/toast";
import { api } from "@reflet/backend/convex/_generated/api";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { useMutation, useQuery } from "convex/react";
import { useState } from "react";
import { convexErrorMessage } from "@/lib/convex-error-message";

/** The key a terminal logs in with. Its secret is known only right after. */
export function useCliKey(organizationId: Id<"organizations">) {
  const keys = useQuery(api.feedback.api_admin.getApiKeys, { organizationId });
  const generateKey = useMutation(api.feedback.api_admin.generateApiKeys);
  const [secret, setSecret] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);

  const cliKeys = keys?.filter((key) => key.source === "cli" && key.isActive);
  const lastUsedAt = Math.max(
    0,
    ...(cliKeys ?? []).map((key) => key.lastUsedAt ?? 0)
  );

  const generate = async () => {
    setIsGenerating(true);
    try {
      const { secretKey } = await generateKey({
        name: "CLI",
        organizationId,
        source: "cli",
      });
      setSecret(secretKey);
    } catch (error) {
      toast.error(
        convexErrorMessage(error, "Couldn’t generate a key. Try again.")
      );
    }
    setIsGenerating(false);
  };

  return {
    count: cliKeys?.length,
    dismissSecret: () => setSecret(null),
    generate,
    isGenerating,
    lastUsedAt: lastUsedAt || null,
    secret,
  };
}

export type CliKey = ReturnType<typeof useCliKey>;
