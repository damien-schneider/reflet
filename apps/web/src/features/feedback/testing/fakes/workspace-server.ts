import { answerQuery } from "@/features/feedback/testing/fakes/server";
import { member } from "@/features/feedback/testing/people";
import { STAGES, workspace } from "@/features/feedback/testing/requests";

interface Acme {
  approvesFirst?: boolean;
  isPublic?: boolean;
  role?: "admin" | "member" | "owner" | null;
}

/** Acme, as Maya sees it: the workspace, its people, its stages, no tags. */
export const answerWorkspace = ({
  approvesFirst = false,
  isPublic = true,
  role = "owner",
}: Acme = {}): void => {
  const { id, name, slug } = workspace();
  answerQuery("organizations/queries:getBySlug", () => ({
    _id: id,
    feedbackSettings: { requireApproval: approvesFirst },
    isPublic,
    name,
    role,
    slug,
    subscriptionTier: "pro",
  }));
  answerQuery("organizations/statuses:list", () => STAGES);
  answerQuery("organizations/members:list", () => [
    member("user-me", "Maya Chen"),
    member("user-2", "Theo Martin"),
  ]);
  answerQuery("feedback/tags:list", () => []);
};
