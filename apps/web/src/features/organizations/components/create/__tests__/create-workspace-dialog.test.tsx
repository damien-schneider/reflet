import { Toaster } from "@ctrl-ui/react/ui/toast";
import { api } from "@reflet/backend/convex/_generated/api";
import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createStore, Provider } from "jotai";
import { beforeEach, expect, it, vi } from "vitest";
import { CreateWorkspaceDialog } from "@/features/organizations/components/create/create-workspace-dialog";
import { toId } from "@/lib/convex-helpers";
import { createWorkspaceOpenAtom } from "@/store/dashboard-atoms";
import { answerLater, resetConvex } from "@/testing/fake-convex";
import { currentAddress, visit } from "@/testing/fake-navigation";

vi.mock("convex/react", () => import("@/testing/fake-convex"));
vi.mock("next/navigation", () => import("@/testing/fake-navigation"));

beforeEach(() => {
  resetConvex();
  visit("/dashboard/acme/roadmap");
});

it("closes when they go back, and leaves them there once it is made", async () => {
  const finish = answerLater(api.organizations.mutations.create);
  const store = createStore();
  render(
    <Provider store={store}>
      <CreateWorkspaceDialog />
      <Toaster />
    </Provider>
  );
  act(() => store.set(createWorkspaceOpenAtom, true));
  await userEvent.type(
    screen.getByRole("textbox", { name: "Name of your product or team" }),
    "Apex{Enter}"
  );
  visit("/dashboard/acme");
  await waitFor(() =>
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
  );

  await finish({ id: toId("organizations", "apex"), slug: "apex" });
  expect(await screen.findByText("Apex is ready")).toBeVisible();
  expect(currentAddress()).toBe("/dashboard/acme");
});
