import { toast } from "@ctrl-ui/react/ui/toast";
import { createStore } from "jotai";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import type { TabKey } from "@/store/tab-atom";
import {
  forgetPerson,
  memoryAtom,
  tabAtom,
  WAITING_ACTION_KEY,
} from "@/store/tab-atom";

const words = z.string();

/** An atom on a page that is open, with what was written there. */
const openPage = (key: TabKey, text: string) => {
  const draftAtom = tabAtom(key, words, "");
  const store = createStore();
  store.sub(draftAtom, () => undefined);
  store.set(draftAtom, text);
  return () => store.get(draftAtom);
};

const keysIn = (storage: Storage) => Object.keys(storage).sort();

beforeEach(() => {
  window.sessionStorage.clear();
  window.localStorage.clear();
});

describe("forgetting a person", () => {
  it("removes every draft of the tab, also one nobody listed", () => {
    const draft = openPage("reflet:a-draft-from-next-year", "Private");
    window.sessionStorage.setItem("reflet:contact-drafts", '{"acme":"Hello"}');
    forgetPerson();
    expect(keysIn(window.sessionStorage)).toEqual([]);
    expect(draft()).toBe("");
  });

  it("empties what lives in memory, also for a page that is not open", () => {
    const filesAtom = memoryAtom<readonly string[]>([]);
    const store = createStore();
    const closePage = store.sub(filesAtom, () => undefined);
    store.set(filesAtom, ["contract.pdf"]);
    forgetPerson();
    expect(store.get(filesAtom)).toEqual([]);

    store.set(filesAtom, ["invoice.pdf"]);
    closePage();
    forgetPerson();
    store.sub(filesAtom, () => undefined);
    expect(store.get(filesAtom)).toEqual([]);
  });

  it("takes the notices away, whose buttons lead to their work", () => {
    const dismiss = vi.spyOn(toast, "dismiss");
    forgetPerson();
    expect(dismiss).toHaveBeenCalledWith();
    dismiss.mockRestore();
  });

  it("removes the action that waits for a sign-in", () => {
    window.localStorage.setItem(WAITING_ACTION_KEY, "{}");
    forgetPerson();
    expect(keysIn(window.localStorage)).toEqual([]);
  });

  it("leaves the settings of the browser and what is not ours", () => {
    const settings = {
      "cookie-consent": "rejected",
      "reflet:docs-choices": '{"framework":"react"}',
      "reflet:single-keys": "false",
      theme: "dark",
    };
    for (const [key, value] of Object.entries(settings)) {
      window.localStorage.setItem(key, value);
    }
    window.sessionStorage.setItem("someone-else", "1");
    forgetPerson();
    expect({ ...window.localStorage }).toEqual(settings);
    expect(keysIn(window.sessionStorage)).toEqual(["someone-else"]);
  });

  it("tells the other tabs, which have drafts of their own", () => {
    const told = vi.spyOn(Storage.prototype, "setItem");
    forgetPerson();
    const [[key = "", value = ""] = []] = told.mock.calls;
    told.mockRestore();

    const draft = openPage("reflet:contact-drafts", "Written in another tab");
    window.dispatchEvent(new StorageEvent("storage", { key, newValue: value }));
    expect(draft()).toBe("");
    expect(keysIn(window.sessionStorage)).toEqual([]);
  });
});

it("removes what does not fit and starts again", () => {
  window.sessionStorage.setItem("reflet:words", '{"not":"words"}');
  const store = createStore();
  const wordsAtom = tabAtom("reflet:words", words, "");
  store.sub(wordsAtom, () => undefined);
  expect(store.get(wordsAtom)).toBe("");
  expect(keysIn(window.sessionStorage)).toEqual([]);
});
