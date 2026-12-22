import type { Doc } from "@reflet/backend/convex/_generated/dataModel";
import { act, renderHook } from "@testing-library/react";
import { ConvexError } from "convex/values";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useReleaseText } from "@/features/changelog/hooks/editor/use-release-text";
import { toId } from "@/lib/convex-helpers";

const createRelease = vi.fn();
const updateRelease = vi.fn();

vi.mock("convex/react", () => ({
  useMutation: (reference: string) =>
    reference === "create" ? createRelease : updateRelease,
  useQuery: () => undefined,
}));

vi.mock("@reflet/backend/convex/_generated/api", () => ({
  api: {
    changelog: {
      mutations: { create: "create", update: "update" },
      queries: { get: "get" },
    },
  },
}));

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
  createRelease.mockResolvedValue(existingId);
  updateRelease.mockResolvedValue(existingId);
});

afterEach(() => {
  vi.useRealTimers();
  vi.resetAllMocks();
});

describe("a release that does not exist yet", () => {
  it("makes no draft out of a suggested version alone", async () => {
    const { rerender, result } = renderText({ suggestedVersion: "" });
    rerender({ suggestedVersion: "4.2" });
    await letItSave();
    expect(createRelease).not.toHaveBeenCalled();
    expect(result.current.saveState).toEqual({ status: "blank" });
  });

  it("makes the draft with the suggested version once there is a title", async () => {
    const { result } = renderText({ suggestedVersion: "4.2" });
    act(() => result.current.setTitle("Faster search"));
    await letItSave();
    expect(createRelease).toHaveBeenCalledWith({
      description: undefined,
      organizationId,
      title: "Faster search",
      version: "4.2",
    });
  });

  it("takes the version somebody chose over the suggested one", async () => {
    const { result } = renderText({ suggestedVersion: "4.2" });
    await act(() => result.current.setVersion("5.0"));
    act(() => result.current.setTitle("Faster search"));
    await letItSave();
    expect(createRelease).toHaveBeenCalledWith(
      expect.objectContaining({ version: "5.0" })
    );
  });

  it("writes what was typed while the first save was on its way", async () => {
    let answer: (value: string) => void = () => undefined;
    const creation = new Promise<string>((resolve) => {
      answer = resolve;
    });
    createRelease.mockReturnValue(creation);
    const { result } = renderText({ suggestedVersion: "" });

    act(() => result.current.setTitle("Fast"));
    await letItSave();
    act(() => result.current.setTitle("Faster search"));
    await letItSave();
    await act(async () => {
      answer(existingId);
      await creation;
    });
    await letItSave();

    expect(createRelease).toHaveBeenCalledTimes(1);
    expect(updateRelease).toHaveBeenCalledWith({
      description: undefined,
      id: existingId,
      title: "Faster search",
    });
  });

  it("keeps the text and says why when the save fails", async () => {
    createRelease.mockRejectedValueOnce(new ConvexError("You are signed out."));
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

describe("a release that exists", () => {
  it("writes only the field that changed", async () => {
    const { result } = renderText({
      initialRelease: existingRelease(),
      suggestedVersion: "4.2",
    });
    act(() => result.current.setTitle("Much faster search"));
    await letItSave();
    expect(updateRelease).toHaveBeenCalledExactlyOnceWith({
      description: undefined,
      id: existingId,
      title: "Much faster search",
    });
  });

  it("saves nothing while nobody types", async () => {
    renderText({
      initialRelease: existingRelease(),
      suggestedVersion: "4.2",
    });
    await letItSave();
    expect(updateRelease).not.toHaveBeenCalled();
  });

  it("clears the text with an empty one", async () => {
    const { result } = renderText({
      initialRelease: existingRelease(),
      suggestedVersion: "",
    });
    act(() => result.current.setDescription("  "));
    await letItSave();
    expect(updateRelease).toHaveBeenCalledWith(
      expect.objectContaining({ description: "", id: existingId })
    );
  });

  it("clears the version with an empty one", async () => {
    const { result } = renderText({
      initialRelease: existingRelease({ version: "4.1" }),
      suggestedVersion: "4.2",
    });
    await act(() => result.current.setVersion(" "));
    expect(updateRelease).toHaveBeenCalledWith({ id: existingId, version: "" });
  });

  it("hands back why a version was refused", async () => {
    updateRelease.mockRejectedValueOnce(
      new ConvexError("Version 4.1 is already used.")
    );
    const { result } = renderText({
      initialRelease: existingRelease(),
      suggestedVersion: "",
    });
    const answer = await act(() => result.current.setVersion("4.1"));
    expect(answer).toBe("Version 4.1 is already used.");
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
