import type { Id } from "@reflet/backend/convex/_generated/dataModel";

export interface GitHubLabel {
  color: string;
  description: string | null;
  id: string;
  name: string;
}

export interface RefletTag {
  _id: Id<"tags">;
  color: string;
  name: string;
}

export type IssueStatus =
  | "open"
  | "under_review"
  | "planned"
  | "in_progress"
  | "completed"
  | "closed";

export interface OrgStatus {
  _id: Id<"organizationStatuses">;
  color: string;
  name: string;
  order: number;
  semanticStatus: IssueStatus;
}

export interface NewLabelMapping {
  autoSync: boolean;
  defaultStatus?: IssueStatus;
  githubLabelColor?: string;
  githubLabelName: string;
  syncClosedIssues?: boolean;
  targetTagId?: Id<"tags">;
}

/**
 * One column per status an imported issue can take. Imports land in the
 * first column (by order) of a status, so that is the one offered.
 */
export function statusChoices(statuses: OrgStatus[]): OrgStatus[] {
  const chosen = new Map<IssueStatus, OrgStatus>();
  for (const status of statuses) {
    const current = chosen.get(status.semanticStatus);
    if (!current || status.order < current.order) {
      chosen.set(status.semanticStatus, status);
    }
  }
  return [...chosen.values()];
}
