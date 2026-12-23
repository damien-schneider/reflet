import { api } from "@reflet/backend/convex/_generated/api";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { VersionRows } from "@/features/changelog/components/settings/version-rows";
import { ProjectContext } from "@/features/project/components/project-context";
import { toId } from "@/lib/convex-helpers";
import { answer, resetConvex } from "@/testing/fake-convex";

vi.mock("convex/react", () => import("@/testing/fake-convex"));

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

beforeEach(() => {
  onChange.mockClear();
  resetConvex();
  answer(api.changelog.queries.getNextVersion, {
    autoVersioning: true,
    current: "4.1",
    defaultIncrement: "minor",
    major: "v5.0.0",
    minor: "v4.2.0",
    patch: "v4.1.1",
  });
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
