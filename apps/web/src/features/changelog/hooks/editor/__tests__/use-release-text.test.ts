import { api } from "@reflet/backend/convex/_generated/api";
import type { Doc, Id } from "@reflet/backend/convex/_generated/dataModel";
import { act, renderHook } from "@testing-library/react";
import { ConvexError } from "convex/values";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useReleaseText } from "@/features/changelog/hooks/editor/use-release-text";
import { toId } from "@/lib/convex-helpers";
import {
  answer,
  answerLater,
  refuse,
  resetConvex,
  sentTo,
} from "@/testing/fake-convex";

vi.mock("convex/react", () => import("@/testing/fake-convex"));

const { create, update } = api.changelog.mutations;
const organizationId = toId("organizations", "org_1");
const existingId = toId("releases", "rel_existing");

const existingRelease = (
  fields: Partial<Doc<"releases">> = {}
): Doc<"releases"> => ({
  _creationTime: 0,
  _id: existingId,
  createdAt: 0,
  description: "Server notes",
  organizationId,
  title: "Faster search",
  updatedAt: 5,
  ...fields,
});

interface HookProps {
  initialRelease?: Doc<"releases">;
  suggestedVersion: string;
}

const renderText = (initialProps: HookProps) =>
  renderHook(
    (props: HookProps) =>
      useReleaseText({
        initialRelease: props.initialRelease,
        organizationId,
        suggestedVersion: props.suggestedVersion,
      }),
    { initialProps }
  );

const letItSave = () => act(() => vi.advanceTimersByTimeAsync(1000));

beforeEach(() => {
  vi.useFakeTimers();
  resetConvex();
  answer(create, existingId);
  answer(update, existingId);
});

afterEach(() => {
  vi.useRealTimers();
});

describe("a release that does not exist yet", () => {
  it("makes no draft out of a suggested version alone", async () => {
    const { rerender, result } = renderText({ suggestedVersion: "" });
    rerender({ suggestedVersion: "4.2" });
    await letItSave();
    expect(sentTo(create)).toEqual([]);
    expect(result.current.saveState).toEqual({ status: "blank" });
  });

  it("makes the draft with the suggested version once there is a title", async () => {
    const { result } = renderText({ suggestedVersion: "4.2" });
    act(() => result.current.setTitle("Faster search"));
    await letItSave();
    expect(sentTo(create)).toEqual([
      {
        description: undefined,
        organizationId,
        title: "Faster search",
        version: "4.2",
      },
    ]);
  });

  it("takes the version somebody chose over the suggested one", async () => {
    const { result } = renderText({ suggestedVersion: "4.2" });
    await act(() => result.current.setVersion("5.0"));
    act(() => result.current.setTitle("Faster search"));
    await letItSave();
    expect(sentTo(create)).toEqual([
      expect.objectContaining({ version: "5.0" }),
    ]);
  });

  it("writes what was typed while the first save was on its way", async () => {
    let finishCreating: (id: Id<"releases">) => void = () => undefined;
    const creation = new Promise<Id<"releases">>((resolve) => {
      finishCreating = resolve;
    });
    answer(create, () => creation);
    const { result } = renderText({ suggestedVersion: "" });

    act(() => result.current.setTitle("Fast"));
    await letItSave();
    act(() => result.current.setTitle("Faster search"));
    await letItSave();
    await act(async () => {
      finishCreating(existingId);
      await creation;
    });
    await letItSave();

    expect(sentTo(create)).toHaveLength(1);
    expect(sentTo(update)).toEqual([
      { description: undefined, id: existingId, title: "Faster search" },
    ]);
  });

  it("stores a version that is picked while the first save is on its way", async () => {
    const finish = answerLater(create);
    const { result } = renderText({ suggestedVersion: "4.2" });
    act(() => result.current.setTitle("Faster search"));
    await letItSave();

    let picking: Promise<string | null> = Promise.resolve("still picking");
    act(() => {
      picking = result.current.setVersion("5.0");
    });
    await finish(existingId);

    expect(await picking).toBeNull();
    expect(sentTo(update)).toEqual([{ id: existingId, version: "5.0" }]);
  });

  it("keeps the text and says why when the save fails", async () => {
    refuse(create, new ConvexError("You are signed out."));
    const { result } = renderText({ suggestedVersion: "" });
    act(() => result.current.setTitle("Faster search"));
    await letItSave();
    expect(result.current.saveState).toEqual({
      message: "You are signed out.",
      status: "failed",
    });
    expect(result.current.text.title).toBe("Faster search");
  });
});

describe("a save that fails while an older one is on its way", () => {
  it("stays failed when the older one arrives, until the next one works", async () => {
    let finishFirst: (id: Id<"releases">) => void = () => undefined;
    const first = new Promise<Id<"releases">>((resolve) => {
      finishFirst = resolve;
    });
    answer(update, ({ title }) => {
      if (title === "Fast") {
        return first;
      }
      throw new ConvexError("You are signed out.");
    });
    const { result } = renderText({
      initialRelease: existingRelease(),
      suggestedVersion: "",
    });
    act(() => result.current.setTitle("Fast"));
    await letItSave();
    act(() => result.current.setTitle("Faster"));
    await letItSave();
    const failed = { message: "You are signed out.", status: "failed" };
    expect(result.current.saveState).toEqual(failed);

    await act(async () => {
      finishFirst(existingId);
      await first;
    });
    expect(result.current.saveState).toEqual(failed);

    answer(update, existingId);
    act(() => result.current.retrySave());
    await letItSave();
    expect(result.current.saveState.status).toBe("saved");
  });
});

describe("a release that exists", () => {
  it("writes only the field that changed", async () => {
    const { result } = renderText({
      initialRelease: existingRelease(),
      suggestedVersion: "4.2",
    });
    act(() => result.current.setTitle("Much faster search"));
    await letItSave();
    expect(sentTo(update)).toEqual([
      { description: undefined, id: existingId, title: "Much faster search" },
    ]);
  });

  it("saves nothing while nobody types", async () => {
    renderText({
      initialRelease: existingRelease(),
      suggestedVersion: "4.2",
    });
    await letItSave();
    expect(sentTo(update)).toEqual([]);
  });

  it("clears the text with an empty one", async () => {
    const { result } = renderText({
      initialRelease: existingRelease(),
      suggestedVersion: "",
    });
    act(() => result.current.setDescription("  "));
    await letItSave();
    expect(sentTo(update)).toEqual([
      expect.objectContaining({ description: "", id: existingId }),
    ]);
  });

  it("clears the version with an empty one", async () => {
    const { result } = renderText({
      initialRelease: existingRelease({ version: "4.1" }),
      suggestedVersion: "4.2",
    });
    await act(() => result.current.setVersion(" "));
    expect(sentTo(update)).toEqual([{ id: existingId, version: "" }]);
  });

  it("hands back why a version was refused", async () => {
    refuse(update, new ConvexError("Version 4.1 is already used."));
    const { result } = renderText({
      initialRelease: existingRelease(),
      suggestedVersion: "",
    });
    const problem = await act(() => result.current.setVersion("4.1"));
    expect(problem).toBe("Version 4.1 is already used.");
  });

  it("shows no version when it would publish without one", () => {
    const { result } = renderText({
      initialRelease: existingRelease(),
      suggestedVersion: "4.2",
    });
    expect(result.current.version).toBe("");
  });

  it("takes over the text of the server while nothing is unsaved", () => {
    const { rerender, result } = renderText({
      initialRelease: existingRelease(),
      suggestedVersion: "",
    });
    rerender({
      initialRelease: existingRelease({ description: "Written by AI" }),
      suggestedVersion: "",
    });
    expect(result.current.text.description).toBe("Written by AI");
  });

  it("keeps an unsaved text when the server changes", () => {
    const { rerender, result } = renderText({
      initialRelease: existingRelease(),
      suggestedVersion: "",
    });
    act(() => result.current.setDescription("My edit"));
    rerender({
      initialRelease: existingRelease({ description: "Someone else" }),
      suggestedVersion: "",
    });
    expect(result.current.text.description).toBe("My edit");
    expect(result.current.saveState.status).toBe("saving");
  });
});
