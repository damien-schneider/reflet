import type { Portal } from "@/features/portal/lib/portal-request";

/** What stands between a visitor's idea and the board: the team, or a spam check. */
export const firstCheck = ({
  feedbackSettings,
  name,
}: Pick<Portal["org"], "feedbackSettings" | "name">): {
  after: string;
  before: string;
} =>
  feedbackSettings?.requireApproval
    ? {
        after: `Thanks. The ${name} team reads your idea first. It goes on the board once they approve it.`,
        before: `The ${name} team reads new ideas before they go on the board.`,
      }
    : {
        after: `Thanks, the ${name} team has your idea. It goes on the board after a quick check.`,
        before: `New ideas get a quick check before they go on the ${name} board.`,
      };
