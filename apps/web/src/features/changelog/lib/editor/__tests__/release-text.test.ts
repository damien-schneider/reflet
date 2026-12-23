import { UNTITLED_RELEASE_TITLE } from "@reflet/backend/convex/changelog/release_text";
import { describe, expect, it } from "vitest";
import {
  editsAfter,
  markSaved,
  releaseCrumb,
  shownText,
  storedText,
  toStored,
} from "@/features/changelog/lib/editor/release-text";

const unsaved = (value: string) => ({ isSaved: false, value });

describe("storedText", () => {
  it("does not show the stand-in for a missing title", () => {
    expect(storedText({ title: UNTITLED_RELEASE_TITLE }).title).toBe("");
  });
});

describe("shownText", () => {
  const stored = { description: "Server", title: "Server title" };

  it("shows an edit until it is saved, then the server", () => {
    const edits = {
      description: { isSaved: true, value: "Mine, saved" },
      title: unsaved("Mine"),
    };
    expect(shownText(edits, stored, true)).toEqual({
      description: "Server",
      title: "Mine",
    });
  });

  it("keeps a saved edit until the new release is loaded", () => {
    const edits = { title: { isSaved: true, value: "Mine" } };
    const empty = { description: "", title: "" };
    expect(shownText(edits, empty, false).title).toBe("Mine");
  });
});

describe("markSaved", () => {
  it("leaves a field unsaved that changed while it was on its way", () => {
    const written = { description: unsaved("a"), title: unsaved("b") };
    const now = { description: unsaved("a"), title: unsaved("bc") };
    expect(markSaved(now, written)).toEqual({
      description: { isSaved: true, value: "a" },
      title: unsaved("bc"),
    });
  });
});

describe("editsAfter", () => {
  it("only keeps what the first save did not carry", () => {
    const sent = { description: "a", title: "b" };
    expect(
      editsAfter({ description: unsaved("a"), title: unsaved("bc") }, sent)
    ).toEqual({ title: unsaved("bc") });
  });
});

describe("toStored", () => {
  it("leaves out what did not change and never saves an empty title", () => {
    expect(toStored({ title: unsaved(" ") })).toEqual({
      description: undefined,
      title: UNTITLED_RELEASE_TITLE,
    });
  });
});

describe("releaseCrumb", () => {
  it("says what the page is about", () => {
    expect(releaseCrumb(undefined)).toBe("New release");
    expect(releaseCrumb({ version: "4.2" })).toBe("Draft 4.2");
    expect(releaseCrumb({ scheduledPublishAt: 1, version: "4.2" })).toBe(
      "Scheduled 4.2"
    );
    expect(releaseCrumb({ publishedAt: 1 })).toBe("Release");
  });
});
