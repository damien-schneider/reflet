import { Toaster, toast } from "@ctrl-ui/react/ui/toast";
import { api } from "@reflet/backend/convex/_generated/api";
import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const remember = vi.hoisted(() => vi.fn());

vi.mock("convex/react", () => import("@/testing/fake-convex"));
vi.mock("next/navigation", () => import("@/testing/fake-navigation"));
vi.mock("@/features/organizations/hooks/use-active-organization", () => ({
  useRememberOrganization: () => remember,
}));

import { CreateWorkspaceForm } from "@/features/organizations/components/create/create-workspace-form";
import { toId } from "@/lib/convex-helpers";
import {
  answer,
  answerLater,
  answerPart,
  refuse,
  resetConvex,
  sentTo,
} from "@/testing/fake-convex";
import { currentAddress, router, visit } from "@/testing/fake-navigation";

const { create } = api.organizations.mutations;
const ORG_ID = toId("organizations", "org1");

const field = () =>
  screen.getByRole("textbox", { name: "Name of your product or team" });

beforeEach(() => {
  vi.clearAllMocks();
  resetConvex();
  visit("/dashboard/workspaces");
  answer(create, { id: ORG_ID, slug: "acme" });
});

afterEach(() => {
  act(() => toast.dismiss());
});

describe("CreateWorkspaceForm", () => {
  it("asks for a name in the field, and stops asking once you type", async () => {
    render(<CreateWorkspaceForm onCreated={vi.fn()} />);
    await userEvent.type(field(), "   {Enter}");
    expect(sentTo(create)).toEqual([]);
    expect(field()).toBeInvalid();
    expect(field()).toHaveAccessibleDescription(/Enter a name first/);
    await userEvent.type(field(), "Acme");
    expect(field()).toBeValid();
  });

  it("creates it at the address on screen and opens its setup", async () => {
    answerPart(api.organizations.address.forName, { slug: "acme-2" });
    answer(create, { id: ORG_ID, slug: "acme-2" });
    const onCreated = vi.fn();
    render(<CreateWorkspaceForm onCreated={onCreated} />);
    await userEvent.type(field(), " Acme ");
    expect(await screen.findByText(/acme-2/)).toBeVisible();
    await userEvent.keyboard("{Enter}");
    await waitFor(() =>
      expect(currentAddress()).toBe("/dashboard/acme-2/start")
    );
    expect(sentTo(create)).toEqual([{ name: "Acme", slug: "acme-2" }]);
    expect(remember).toHaveBeenCalledWith("org1");
    expect(onCreated).toHaveBeenCalledOnce();
  });

  it("leaves somebody where they went meanwhile, with a way to it", async () => {
    const finish = answerLater(create);
    render(<Toaster />);
    const page = render(<CreateWorkspaceForm onCreated={vi.fn()} />);
    await userEvent.type(field(), "Acme{Enter}");
    visit("/dashboard/account");
    page.unmount();
    await finish({ id: ORG_ID, slug: "acme" });

    await userEvent.click(await screen.findByRole("button", { name: "Open" }));
    expect(currentAddress()).toBe("/dashboard/acme/start");
    expect(router.push).toHaveBeenCalledOnce();
  });

  it("does not call the name taken once it is theirs", async () => {
    const { forName } = api.organizations.address;
    const finish = answerLater(create);
    answerPart(forName, { isTaken: false, slug: "acme" });
    render(<CreateWorkspaceForm onCreated={vi.fn()} />);
    await userEvent.type(field(), "Acme");
    expect(await screen.findByText(/reflet.app\/acme/)).toBeVisible();
    await userEvent.keyboard("{Enter}");
    answerPart(forName, { isTaken: true, slug: "acme-2" });
    expect(screen.queryByText(/That name is in use/)).not.toBeInTheDocument();
    await finish({ id: ORG_ID, slug: "acme" });
  });

  it("does not say so either when it was sent before the lookup", async () => {
    const finish = answerLater(create);
    render(<CreateWorkspaceForm onCreated={vi.fn()} />);
    await userEvent.type(field(), "Acme{Enter}");
    answerPart(api.organizations.address.forName, {
      isTaken: true,
      slug: "acme-2",
    });
    await expect(screen.findByText(/That name is in use/)).rejects.toThrow();
    await finish({ id: ORG_ID, slug: "acme" });
  });

  it("keeps the name and says so when it fails", async () => {
    refuse(create);
    render(<CreateWorkspaceForm onCreated={vi.fn()} />);
    await userEvent.type(field(), "Acme{Enter}");
    expect(
      await screen.findByText("Couldn’t create the workspace. Try again.")
    ).toBeVisible();
    expect(field()).toHaveValue("Acme");
    expect(
      screen.getByRole("button", { name: "Create workspace" })
    ).not.toHaveAttribute("aria-disabled", "true");
  });
});
