import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { signInAs } from "@/testing/fake-auth-client";
import { useAuthGuard } from "./use-auth-guard";

const mockOpenAuthDialog = vi.fn();

vi.mock("jotai", () => ({
  atom: (val: unknown) => val,
  useSetAtom: () => mockOpenAuthDialog,
}));

vi.mock("@/lib/auth-client", () => import("@/testing/fake-auth-client"));
vi.mock("@/store/auth", () => ({
  openAuthDialogAtom: "mock-atom",
}));

describe("useAuthGuard", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("returns isAuthenticated true when session has user id", () => {
    signInAs({ id: "user-123" });
    const { result } = renderHook(() => useAuthGuard());
    expect(result.current.isAuthenticated).toBe(true);
  });

  it("returns isAuthenticated false when session is null", () => {
    signInAs(null);
    const { result } = renderHook(() => useAuthGuard());
    expect(result.current.isAuthenticated).toBe(false);
  });

  it("returns isAuthenticated false when user has no id", () => {
    signInAs({});
    const { result } = renderHook(() => useAuthGuard());
    expect(result.current.isAuthenticated).toBe(false);
  });

  it("returns userId from session", () => {
    signInAs({ id: "user-456" });
    const { result } = renderHook(() => useAuthGuard());
    expect(result.current.userId).toBe("user-456");
  });

  it("returns undefined userId when not authenticated", () => {
    signInAs(null);
    const { result } = renderHook(() => useAuthGuard());
    expect(result.current.userId).toBeUndefined();
  });

  it("guard executes action when authenticated", () => {
    signInAs({ id: "user-123" });
    const action = vi.fn().mockReturnValue("result");
    const { result } = renderHook(() => useAuthGuard());

    let returnValue: unknown;
    act(() => {
      returnValue = result.current.guard(action);
    });

    expect(action).toHaveBeenCalledOnce();
    expect(returnValue).toBe("result");
    expect(mockOpenAuthDialog).not.toHaveBeenCalled();
  });

  it("guard opens auth dialog when not authenticated", () => {
    signInAs(null);
    const action = vi.fn();
    const { result } = renderHook(() => useAuthGuard());

    let returnValue: unknown;
    act(() => {
      returnValue = result.current.guard(action);
    });

    expect(action).not.toHaveBeenCalled();
    expect(returnValue).toBeUndefined();
    expect(mockOpenAuthDialog).toHaveBeenCalledWith({
      message: "Sign in to continue",
    });
  });

  it("guard uses custom message when provided", () => {
    signInAs(null);
    const action = vi.fn();
    const { result } = renderHook(() =>
      useAuthGuard({ message: "Sign in to vote" })
    );

    act(() => {
      result.current.guard(action);
    });

    expect(mockOpenAuthDialog).toHaveBeenCalledWith({
      message: "Sign in to vote",
    });
  });
});
