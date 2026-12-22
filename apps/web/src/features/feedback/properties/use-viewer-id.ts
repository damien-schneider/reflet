"use client";

import { authClient } from "@/lib/auth-client";

/** The account that is looking, for "Assigned to me". */
export const useViewerId = (): string | undefined =>
  authClient.useSession().data?.user?.id;
