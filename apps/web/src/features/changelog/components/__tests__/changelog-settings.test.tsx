import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { FunctionReference } from "convex/server";
import { getFunctionName } from "convex/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { VersionRows } from "@/features/changelog/components/settings/version-rows";
import { ProjectContext } from "@/features/project/components/project-context";
import { toId } from "@/lib/convex-helpers";

vi.mock("convex/react", () => ({
  useQuery: (reference: FunctionReference<"query">) =>
    getFunctionName(reference).endsWith("getNextVersion")
      ? {
          autoVersioning: true,
          current: "4.1",
          defaultIncrement: "minor",
          major: "v5.0.0",
          minor: "v4.2.0",
          patch: "v4.1.1",
        }
      : undefined,
}));

const onChange = vi.fn();

const renderRows = (isAdmin: boolean) =>
  render(
    <ProjectContext
      value={{
        isAdmin,
        isOwner: false,
        organizationId: toId("organizations", "org_1"),
        orgSlug: "acme",
      }}
    >
      <VersionRows onChange={onChange} settings={{}} />
    </ProjectContext>
  );

afterEach(() => {
  vi.clearAllMocks();
});

describe("the version settings", () => {
  it("change at once for an admin", async () => {
    renderRows(true);
    const [first] = screen.getAllByRole("switch");
    expect(first).toBeDefined();
    if (first) {
      await userEvent.click(first);
    }
    expect(onChange).toHaveBeenCalledOnce();
  });

  it("can be read, not changed, by a member", async () => {
    renderRows(false);
    const [first] = screen.getAllByRole("switch");
    expect(first).toHaveAttribute("aria-readonly", "true");
    if (first) {
      await userEvent.click(first);
    }
    expect(onChange).not.toHaveBeenCalled();
  });
});
