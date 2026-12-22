import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useReleaseSetup } from "@/features/changelog/hooks/setup/use-release-setup";

const bringIn = vi.fn();
const onDone = vi.fn();
const onSave = vi.fn();

const renderSetup = () =>
  renderHook(() =>
    useReleaseSetup({ bringIn, onDone, onSave, settings: undefined })
  );

afterEach(() => {
  vi.resetAllMocks();
});

describe("useReleaseSetup", () => {
  it("saves nothing before the last step", async () => {
    const { result } = renderSetup();
    expect(result.current.step?.id).toBe("start");
    await act(async () => result.current.next());
    expect(result.current.step?.id).toBe("details");
    expect(onSave).not.toHaveBeenCalled();
  });

  it("saves the plan, turns the import on and closes", async () => {
    onSave.mockResolvedValue(true);
    bringIn.mockResolvedValue(true);
    const { result } = renderSetup();
    act(() => result.current.choose("github"));
    await act(async () => result.current.next());
    act(() => result.current.changeSettings({ versionIncrement: "minor" }));
    await act(async () => result.current.next());
    expect(result.current.isLast).toBe(true);
    await act(async () => result.current.next());

    expect(onSave).toHaveBeenCalledWith(
      expect.objectContaining({
        pushToGithubOnPublish: false,
        versionIncrement: "minor",
      })
    );
    expect(bringIn).toHaveBeenCalledWith(true);
    expect(onDone).toHaveBeenCalled();
  });

  it("stays open when GitHub refuses to send new releases", async () => {
    onSave.mockResolvedValue(true);
    bringIn.mockResolvedValue(false);
    const { result } = renderSetup();
    await act(async () => result.current.next());
    await act(async () => result.current.next());
    expect(onDone).not.toHaveBeenCalled();
    expect(result.current.isSaving).toBe(false);
  });
});
