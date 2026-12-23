import { DEFAULT_STATUSES } from "@reflet/backend/convex/organizations/status_definitions";
import type { StageStatus, WorkspaceStage } from "@/lib/stage";

/** The stages a new workspace starts with. */
export const STAGES = DEFAULT_STATUSES.map(
  ({ name, order, semanticStatus }): WorkspaceStage => ({
    _id: semanticStatus,
    name,
    order,
    semanticStatus,
  })
);

export interface RoadmapCard {
  id: string;
  title: string;
  votes: number;
}

/** The request you move in this example. */
export const MOVING_CARD: RoadmapCard = {
  id: "dark-mode",
  title: "Dark mode for the dashboard",
  votes: 47,
};

/** What people see on the public roadmap, before your request lands on it. */
export const PUBLIC_LANES = [
  {
    cards: [
      { id: "api", title: "Publish release notes from the API", votes: 14 },
    ],
    status: "planned",
  },
  {
    cards: [{ id: "csv", title: "Export the roadmap to CSV", votes: 31 }],
    status: "in_progress",
  },
  {
    cards: [{ id: "invoice", title: "Invoices in euros", votes: 22 }],
    status: "completed",
  },
] as const satisfies readonly {
  cards: readonly RoadmapCard[];
  status: StageStatus;
}[];
