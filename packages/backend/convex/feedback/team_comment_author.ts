import type { Doc } from "../_generated/dataModel";

/**
 * Who wrote a comment sent with the team's secret key. Members see which agent
 * it was; its name often holds a person's login and machine, so everyone else
 * sees the organization.
 */
export function teamCommentAuthor(
  comment: Doc<"comments">,
  viewer: { isMember: boolean; organization: Doc<"organizations"> }
): { image?: string; name: string } | undefined {
  if (!comment.isOfficial) {
    return;
  }
  if (viewer.isMember && comment.agentName) {
    return { name: comment.agentName };
  }
  const { logo, name } = viewer.organization;
  return { image: logo, name };
}
