import { Toaster } from "@ctrl-ui/react/ui/toast";
import type { RenderResult } from "@testing-library/react";
import { render } from "@testing-library/react";
import { Provider } from "jotai";
import type { WorkspaceRole } from "@/features/project/components/project-context";
import { ProjectContext } from "@/features/project/components/project-context";
import { toId } from "@/lib/convex-helpers";

export const ORG_ID = toId("organizations", "org");

/** Shows a page the way the app does, toasts included, to somebody with this role. */
export const renderInWorkspace = (
  page: React.ReactNode,
  role: WorkspaceRole = "owner"
): RenderResult =>
  render(
    <Provider>
      <ProjectContext
        value={{
          isAdmin: role !== "member",
          isOwner: role === "owner",
          organizationId: ORG_ID,
          orgSlug: "acme",
        }}
      >
        {page}
        <Toaster />
      </ProjectContext>
    </Provider>
  );
