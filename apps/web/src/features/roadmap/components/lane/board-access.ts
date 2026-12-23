import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import type { MoveRequest } from "@/features/roadmap/hooks/use-move-request";
import type { BoardStage } from "@/features/roadmap/lib/board";

/** What this viewer can do on the board. The same for every lane. */
export interface BoardAccess {
  /** Admins change the stages themselves. */
  canManageStages: boolean;
  /** Every member moves cards and writes requests down. */
  canMove: boolean;
  move: MoveRequest;
  organizationId: Id<"organizations">;
  requestHref: (requestId: string) => string;
  stages: readonly BoardStage[];
}
