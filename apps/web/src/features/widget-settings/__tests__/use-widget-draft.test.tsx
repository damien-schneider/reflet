import { renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { Surface } from "@/features/widget-settings/components/options/surface-options";
import { useWidgetDraft } from "@/features/widget-settings/hooks/use-widget-draft";
import type { WidgetValues } from "@/features/widget-settings/lib/widget-values";

const VALUES: WidgetValues = {
  allowScreenshots: true,
  chats: {},
  enabled: true,
  label: "",
  launcher: "icon_text",
  position: "bottom-right",
  showReleaseNotes: true,
  showRoadmap: true,
  whoCanPost: "everyone",
};

const draftFor = (surface: Surface, edits: Partial<WidgetValues> = {}) =>
  renderHook(() =>
    useWidgetDraft({
      chat: undefined,
      facts: {
        answers: {},
        hideBranding: false,
        install: "react",
        workspace: { name: "Acme", slug: "acme" },
      },
      surface,
      values: { ...VALUES, ...edits },
    })
  ).result.current.draft;

describe("the draft of the preview", () => {
  it("names the tab of the chosen row, in the widget that has tabs", () => {
    expect(draftFor("notes")).toMatchObject({
      install: "script",
      tab: "changelog",
    });
    expect(draftFor("roadmap")).toMatchObject({
      install: "script",
      tab: "roadmap",
    });
    expect(draftFor("feedback")).toMatchObject({
      install: "react",
      tab: undefined,
    });
  });

  it("names no tab that is turned off", () => {
    expect(draftFor("notes", { showReleaseNotes: false })).toMatchObject({
      tab: undefined,
    });
    expect(draftFor("roadmap", { showRoadmap: false })).toMatchObject({
      tab: undefined,
    });
  });
});
