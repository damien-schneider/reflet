import { api } from "@reflet/backend/convex/_generated/api";
import { member } from "@/features/feedback/testing/people";
import { STAGES, workspace } from "@/features/feedback/testing/requests";
import { answer, answerPart } from "@/testing/fake-convex";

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
  answerPart(api.organizations.queries.getBySlug, {
    _id: id,
    feedbackSettings: { requireApproval: approvesFirst },
    isPublic,
    name,
    role,
    slug,
    subscriptionTier: "pro",
  });
  answer(api.organizations.statuses.list, STAGES);
  answer(api.organizations.members.list, [
    member("user-me", "Maya Chen"),
    member("user-2", "Theo Martin"),
  ]);
  answer(api.feedback.tags.list, []);
};
