import { api } from "@reflet/backend/convex/_generated/api";
import { useQuery } from "convex/react";
import type { Person } from "@/lib/person";

/** The person using the dashboard. Without a name yet while it loads. */
export const useSignedInPerson = (): Person => {
  const user = useQuery(api.auth.queries.getCurrentUser);
  return { avatarUrl: user?.image, email: user?.email, name: user?.name };
};
