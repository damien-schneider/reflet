"use client";

import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { createContext, use } from "react";

export type WorkspaceRole = "admin" | "member" | "owner";

export interface ProjectContextValue {
  /** Owner or admin: may change settings. */
  isAdmin: boolean;
  isOwner: boolean;
  organizationId: Id<"organizations">;
  orgSlug: string;
}

export const ProjectContext = createContext<ProjectContextValue | null>(null);

/** For a component that also works outside a workspace, e.g. account settings. */
export function useOptionalProject(): ProjectContextValue | null {
  return use(ProjectContext);
}

export function useProjectContext(): ProjectContextValue {
  const context = use(ProjectContext);
  if (!context) {
    throw new Error("useProjectContext must be used within a ProjectBoundary");
  }
  return context;
}
