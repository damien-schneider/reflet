import NewReleaseRoute from "@app/(app)/dashboard/[orgSlug]/changelog/new/page";
import { api } from "@reflet/backend/convex/_generated/api";
import { act, render, screen } from "@testing-library/react";
import { Suspense } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { answerPart, resetConvex } from "@/testing/fake-convex";
import { visit } from "@/testing/fake-navigation";

vi.mock("convex/react", () => import("@/testing/fake-convex"));
vi.mock("next/navigation", () => import("@/testing/fake-navigation"));
vi.mock("@/features/changelog/components/editor/release-editor", () => ({
  ReleaseEditor: () => <input aria-label="Title" />,
}));
vi.mock("@/features/changelog/components/editor/saved-release", () => ({
  SavedRelease: ({ releaseId }: { releaseId: string }) => (
    <p>{`Saved: ${releaseId}`}</p>
  ),
}));

const NEW = "/dashboard/acme/changelog/new";
const SAVED = "/dashboard/acme/changelog/release_1/edit";

const openPage = async (address: string) => {
  visit(address);
  await act(async () => {
    render(
      <Suspense>
        <NewReleaseRoute params={Promise.resolve({ orgSlug: "acme" })} />
      </Suspense>
    );
    await Promise.resolve();
  });
};

beforeEach(() => {
  resetConvex();
  answerPart(api.organizations.queries.getBySlug, { role: "admin" });
});

describe("the page of a new release", () => {
  it("keeps the editor when the first save gives the draft its address", async () => {
    await openPage(NEW);
    const title = screen.getByLabelText("Title");
    visit(SAVED);
    expect(screen.getByLabelText("Title")).toBe(title);
  });

  it("opens the saved draft when the browser goes back to it", async () => {
    await openPage(SAVED);
    expect(screen.getByText("Saved: release_1")).toBeInTheDocument();
    expect(screen.queryByLabelText("Title")).not.toBeInTheDocument();
  });

  it("starts another draft when they come back to new", async () => {
    await openPage(NEW);
    const title = screen.getByLabelText("Title");
    visit(SAVED);
    visit(NEW);
    expect(screen.getByLabelText("Title")).not.toBe(title);
  });
});
