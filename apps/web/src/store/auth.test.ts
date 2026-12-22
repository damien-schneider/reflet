import { createStore } from "jotai";
import { describe, expect, it } from "vitest";
import {
  authDialogMessageAtom,
  authDialogOpenAtom,
  closeAuthDialogAtom,
  openAuthDialogAtom,
} from "./auth";

describe("the sign-in dialog", () => {
  it("opens without a reason", () => {
    const store = createStore();
    store.set(openAuthDialogAtom);
    expect(store.get(authDialogOpenAtom)).toBe(true);
    expect(store.get(authDialogMessageAtom)).toBeNull();
  });

  it("says why it asks, and forgets the reason of the last time", () => {
    const store = createStore();
    store.set(openAuthDialogAtom, { message: "Sign in to vote." });
    expect(store.get(authDialogMessageAtom)).toBe("Sign in to vote.");
    store.set(openAuthDialogAtom, {});
    expect(store.get(authDialogMessageAtom)).toBeNull();
  });

  it("closes and drops the reason", () => {
    const store = createStore();
    store.set(openAuthDialogAtom, { message: "Sign in to vote." });
    store.set(closeAuthDialogAtom);
    expect(store.get(authDialogOpenAtom)).toBe(false);
    expect(store.get(authDialogMessageAtom)).toBeNull();
  });
});
