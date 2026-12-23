import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Provider } from "jotai";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ShortcutSheet } from "@/features/dashboard/components/shortcuts/shortcut-sheet";
import { workspaceSections } from "@/features/dashboard/lib/navigation/sections";
import { useKeyboardShortcuts } from "@/hooks/use-keyboard-shortcuts";
import { usePageShortcuts } from "@/hooks/use-page-shortcuts";
import { router, visit } from "@/testing/fake-navigation";

vi.mock("next/navigation", () => import("@/testing/fake-navigation"));

const closeConversation = vi.fn<() => void>();
const PAGE_KEYS = {
  shortcuts: [{ keys: ["E"], label: "Close conversation" }],
  title: "Inbox",
};

function InboxPage() {
  usePageShortcuts(PAGE_KEYS);
  useKeyboardShortcuts({ e: closeConversation, i: closeConversation });
  return <input aria-label="Reply" />;
}

const renderPage = () =>
  render(
    <Provider>
      <InboxPage />
      <ShortcutSheet
        sections={workspaceSections({ isAdmin: true, slug: "acme" })}
      />
    </Provider>
  );

describe("the keys of the dashboard", () => {
  beforeEach(() => {
    visit("/dashboard/acme");
    closeConversation.mockReset();
  });
  afterEach(() => window.localStorage.clear());

  it("open a section with G and its letter, and nothing else", async () => {
    renderPage();
    await userEvent.keyboard("gi");
    expect(router.push).toHaveBeenCalledExactlyOnceWith(
      "/dashboard/acme/inbox"
    );
    expect(closeConversation).not.toHaveBeenCalled();
  });

  it("leave a letter to the page without G", async () => {
    renderPage();
    await userEvent.keyboard("e");
    expect(closeConversation).toHaveBeenCalledOnce();
    expect(router.push).not.toHaveBeenCalled();
  });

  it("are words while somebody writes", async () => {
    renderPage();
    const reply = screen.getByRole("textbox", { name: "Reply" });
    await userEvent.type(reply, "gi?");
    expect(reply).toHaveValue("gi?");
    expect(router.push).not.toHaveBeenCalled();
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("are listed behind ?, those of the page first", async () => {
    renderPage();
    await userEvent.keyboard("?");
    const sheet = screen.getByRole("dialog", { name: "Keyboard shortcuts" });
    expect(
      within(sheet)
        .getAllByRole("region")
        .map((region) => within(region).getByRole("heading").textContent)
    ).toEqual(["Inbox", "Go to", "Anywhere"]);
    expect(within(sheet).getByText("Close conversation")).toBeVisible();
    // On the list, so the arrows scroll it. The switch is one Tab further.
    await waitFor(() =>
      expect(document.activeElement).toContainElement(
        within(sheet).getByText("Close conversation")
      )
    );
  });

  it("give the focus back to the page that had it", async () => {
    render(
      <Provider>
        <main tabIndex={-1}>
          <a href="/dashboard/acme/feedback">Back to all requests</a>
        </main>
        <ShortcutSheet
          sections={workspaceSections({ isAdmin: true, slug: "acme" })}
        />
      </Provider>
    );
    act(() => screen.getByRole("main").focus());
    await userEvent.keyboard("?");
    await screen.findByRole("dialog", { name: "Keyboard shortcuts" });
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(screen.getByRole("main")).toHaveFocus();
  });

  it("can be turned off, for people who speak to their computer", async () => {
    renderPage();
    await userEvent.keyboard("?");
    await userEvent.click(
      screen.getByRole("switch", { name: "Single-key shortcuts" })
    );
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await userEvent.keyboard("egi?");
    expect(closeConversation).not.toHaveBeenCalled();
    expect(router.push).not.toHaveBeenCalled();
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(window.localStorage.getItem("reflet:single-keys")).toBe("false");
  });
});
