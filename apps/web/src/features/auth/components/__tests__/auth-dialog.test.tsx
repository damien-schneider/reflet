import { api } from "@reflet/backend/convex/_generated/api";
import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createStore, Provider } from "jotai";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { AuthDialog } from "@/features/auth/components/auth-dialog";
import { toId } from "@/lib/convex-helpers";
import type { PortalAction } from "@/store/portal";
import {
  commentDraftsAtom,
  signInForAtom,
  unfinishedActionAtom,
} from "@/store/portal";
import { resetAuthClient } from "@/testing/fake-auth-client";
import { answer, resetConvex } from "@/testing/fake-convex";
import { currentAddress, router, visit } from "@/testing/fake-navigation";

vi.mock("convex/react", () => import("@/testing/fake-convex"));
vi.mock("next/navigation", () => import("@/testing/fake-navigation"));
vi.mock("@/lib/auth-client", () => import("@/testing/fake-auth-client"));
vi.mock("@reflet/env/web", () => ({
  env: { NEXT_PUBLIC_SKIP_EMAIL_VERIFICATION: "false" },
}));
vi.mock("next/link", () => ({
  default: ({
    href,
    onNavigate,
    ...props
  }: React.ComponentProps<"a"> & { onNavigate?: () => void }) => (
    <a
      {...props}
      href={href}
      onClick={(event) => {
        event.preventDefault();
        onNavigate?.();
      }}
    />
  ),
}));

const IDEA = "/acme/feedback/idea_1";
const feedbackId = toId("feedback", "idea_1");
const comment: PortalAction = { body: "Please.", feedbackId, kind: "comment" };

/** A visitor has just pressed Post on an idea. */
const askToSignIn = async () => {
  const store = createStore();
  store.sub(unfinishedActionAtom, () => undefined);
  render(
    <Provider store={store}>
      <AuthDialog />
    </Provider>
  );
  act(() => store.set(signInForAtom, comment));
  await screen.findByLabelText("Email");
  return {
    comments: () => store.get(commentDraftsAtom),
    unfinished: () => store.get(unfinishedActionAtom),
  };
};

const enterEmail = async () => {
  answer(api.auth.helpers.checkEmailExists, { exists: true });
  await userEvent.type(
    screen.getByLabelText("Email"),
    "ada@acme.example{Enter}"
  );
  return await screen.findByLabelText("Password");
};

const isClosed = () =>
  waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());

/** The dialog loads it when it opens, which takes long on a busy machine. */
beforeAll(async () => {
  await import("@/features/auth/components/unified-auth/unified-auth-form");
}, 30_000);

beforeEach(() => {
  vi.clearAllMocks();
  window.localStorage.clear();
  window.sessionStorage.clear();
  resetAuthClient();
  resetConvex();
  visit(IDEA);
});

describe("the sign-in over an idea", () => {
  it("forgets the action when it is closed, and gives the words back", async () => {
    const { comments, unfinished } = await askToSignIn();
    await userEvent.keyboard("{Escape}");
    await isClosed();
    expect(unfinished()).toBeNull();
    expect(comments()).toEqual({ [feedbackId]: "Please." });
    expect(window.localStorage).toHaveLength(0);
  });

  it("keeps the action for whoever signs in, and the idea in the history", async () => {
    const { unfinished } = await askToSignIn();
    await userEvent.type(await enterEmail(), "password{Enter}");
    await isClosed();
    expect(unfinished()).toEqual(comment);
    expect(router.push).toHaveBeenCalledWith(IDEA);
    expect(router.replace).not.toHaveBeenCalled();
    expect(currentAddress()).toBe(IDEA);
  });

  it("does not stay open over the page for a forgotten password", async () => {
    const { unfinished } = await askToSignIn();
    await enterEmail();
    await userEvent.click(
      screen.getByRole("link", { name: "Forgot password?" })
    );
    await isClosed();
    expect(unfinished()).toEqual(comment);
  });
});
