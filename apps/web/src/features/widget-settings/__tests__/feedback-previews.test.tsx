import { render, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type {
  DraftTab,
  WidgetDraft,
} from "@/features/widget-settings/lib/widget-draft";
import { ScriptWidgetPreview } from "@/features/widget-settings/preview/feedback-previews";

const SEEN_KEY = "reflet_changelog_seen_preview";

/** Shows the preview, and lets the script leave its widget on the page. */
const showPreview = (tab?: DraftTab) => {
  const open = vi.fn();
  const draft = {
    answers: {},
    config: {
      allowScreenshots: true,
      enabled: true,
      label: null,
      launcher: "icon_text",
      position: "bottom-right",
      showReleaseNotes: true,
      showRoadmap: true,
      whoCanPost: "everyone",
    },
    install: "script",
    kind: "feedback",
    tab,
    workspace: { name: "Acme", slug: "acme" },
  } satisfies WidgetDraft;
  render(<ScriptWidgetPreview draft={draft} />);
  window.__refletFeedbackWidgetInstance = { destroy: vi.fn(), open };
  document
    .querySelector("script[src='/widget/reflet-feedback.v1.js']")
    ?.dispatchEvent(new Event("load"));
  return open;
};

describe("the preview of the script tag widget", () => {
  afterEach(() => {
    window.__refletFeedbackWidgetInstance = undefined;
    window.localStorage.clear();
  });

  it.each(["changelog", "roadmap", undefined] as const)(
    "opens on the chosen tab: %s",
    async (tab) => {
      const open = showPreview(tab);
      await waitFor(() => expect(open).toHaveBeenCalledExactlyOnceWith(tab));
    }
  );

  it("shows the notes as new again after each edit", () => {
    window.localStorage.setItem(SEEN_KEY, "1");
    showPreview("changelog");
    expect(window.localStorage.getItem(SEEN_KEY)).toBeNull();
  });
});
