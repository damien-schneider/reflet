import { SidebarProvider } from "@ctrl-ui/react/ui/sidebar";
import { api } from "@reflet/backend/convex/_generated/api";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Provider } from "jotai";
import { beforeEach, expect, it, vi } from "vitest";
import { AccountMenu } from "@/features/dashboard/components/menus/account-menu";
import { RefletSupport } from "@/features/dashboard/components/reflet-help/reflet-support";
import { toId } from "@/lib/convex-helpers";
import { answer, refuse, resetConvex } from "@/testing/fake-convex";
import { pretendLayout } from "@/testing/fake-layout";

vi.mock("convex/react", () => import("@/testing/fake-convex"));
vi.mock("next/navigation", () => import("@/testing/fake-navigation"));

const { findOpenDeskByPublicKey } = api.support.settings;
const { listForUser } = api.support.conversations;

const deskAnswers = () =>
  answer(findOpenDeskByPublicKey, {
    _id: toId("organizations", "reflet"),
    name: "Reflet",
    slug: "reflet",
  });

const openSupport = async () => {
  await userEvent.click(screen.getByRole("button", { name: "Maya Chen" }));
  await userEvent.click(
    await screen.findByRole("menuitem", { name: "Contact Reflet support" })
  );
};

const sheet = () => screen.findByRole("dialog", { name: "Reflet support" });

beforeEach(() => {
  resetConvex();
  pretendLayout();
  answer(listForUser, []);
});

const renderFrame = () =>
  render(
    <Provider>
      <SidebarProvider>
        <AccountMenu
          person={{ name: "Maya Chen" }}
          side="top"
          trigger={<button type="button">Maya Chen</button>}
        />
        <RefletSupport />
      </SidebarProvider>
    </Provider>
  );

it("opens although the desk did not load with the page", async () => {
  refuse(findOpenDeskByPublicKey);
  renderFrame();
  deskAnswers();
  await openSupport();
  expect(await sheet()).toBeVisible();
});

it("stays open with what is written while the server fails", async () => {
  deskAnswers();
  renderFrame();
  await openSupport();
  const message = await screen.findByRole("textbox", { name: "Message" });
  await userEvent.type(message, "The import stops");
  refuse(findOpenDeskByPublicKey);
  expect(message).toHaveValue("The import stops");
  expect(await sheet()).toContainElement(message);
});

it("says so in its own place when the conversations don’t load", async () => {
  vi.spyOn(console, "error").mockImplementation(() => undefined);
  deskAnswers();
  refuse(listForUser);
  renderFrame();
  await openSupport();
  expect(await sheet()).toHaveTextContent("Your conversations didn’t load.");
});
