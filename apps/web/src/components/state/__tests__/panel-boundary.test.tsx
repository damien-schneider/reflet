import { api } from "@reflet/backend/convex/_generated/api";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useQuery } from "convex/react";
import { beforeEach, expect, it, vi } from "vitest";
import { PanelBoundary } from "@/components/state/panel-boundary";
import { answer, refuse, resetConvex } from "@/testing/fake-convex";

vi.mock("convex/react", () => import("@/testing/fake-convex"));

const { getUnreadCount } = api.notifications.queries;

function Count() {
  return <p>{useQuery(getUnreadCount)} new</p>;
}

beforeEach(resetConvex);

it("keeps the page when a panel over it fails, and loads it again", async () => {
  vi.spyOn(console, "error").mockImplementation(() => undefined);
  refuse(getUnreadCount);
  render(
    <>
      <p>The page</p>
      <PanelBoundary subject="Your notifications">
        <Count />
      </PanelBoundary>
    </>
  );
  expect(screen.getByRole("alert")).toHaveTextContent(
    "Your notifications didn’t load."
  );
  expect(screen.getByText("The page")).toBeVisible();

  answer(getUnreadCount, 2);
  await userEvent.click(screen.getByRole("button", { name: "Try again" }));
  expect(screen.getByText("2 new")).toBeVisible();
  expect(screen.queryByRole("alert")).toBeNull();
});
