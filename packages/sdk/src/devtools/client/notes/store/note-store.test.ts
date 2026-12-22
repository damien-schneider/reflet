import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { DevNote } from "./dev-note";
import type { NoteDatabase } from "./note-database";
import { NoteStore, unsentNoteCount } from "./note-store";

function aNote(id: string, overrides: Partial<DevNote> = {}): DevNote {
  return {
    capturedContext: {},
    createdAt: 1,
    id,
    note: `Note ${id}`,
    selection: {
      componentStack: [],
      html: "<button></button>",
      label: "button",
      rect: { height: 0, width: 0, x: 0, y: 0 },
      selector: "button",
    },
    source: null,
    ...overrides,
  };
}

function setup(stored: DevNote[] = []) {
  const saved = Promise.resolve();
  const database = {
    add: vi.fn<NoteDatabase["add"]>(() => saved),
    attachCloseUp: vi.fn<NoteDatabase["attachCloseUp"]>(() => saved),
    load: vi.fn<NoteDatabase["load"]>(() => Promise.resolve(stored)),
    patch: vi.fn<NoteDatabase["patch"]>(() => saved),
    readCloseUp: vi.fn<NoteDatabase["readCloseUp"]>(() =>
      Promise.resolve(null)
    ),
    remove: vi.fn<NoteDatabase["remove"]>(() => saved),
  } satisfies NoteDatabase;
  const store = new NoteStore(database);
  const shownIds = () => store.getSnapshot().notes.map((note) => note.id);
  return { database, shownIds, store };
}

async function opened(stored: DevNote[]) {
  const context = setup(stored);
  context.store.subscribe(() => undefined);
  await vi.waitFor(() =>
    expect(context.store.getSnapshot().status).toBe("ready")
  );
  return context;
}

beforeEach(() => {
  vi.stubGlobal("BroadcastChannel", undefined);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("NoteStore", () => {
  it("lists what the device holds, newest first", async () => {
    const { shownIds } = await opened([
      aNote("old", { createdAt: 1 }),
      aNote("new", { createdAt: 2 }),
    ]);
    expect(shownIds()).toEqual(["new", "old"]);
  });

  it("shows a change before it is saved", async () => {
    const { shownIds, store } = await opened([aNote("a")]);
    const saving = store.add(aNote("b", { createdAt: 2 }));
    expect(shownIds()).toEqual(["b", "a"]);
    await saving;
    expect(shownIds()).toEqual(["b", "a"]);
  });

  it("takes back a change the device refused, and keeps the others", async () => {
    const { database, shownIds, store } = await opened([
      aNote("a", { createdAt: 3 }),
      aNote("b", { createdAt: 2 }),
    ]);
    database.remove.mockRejectedValue(new Error("Disk error"));
    const removing = store.remove(["a"]);
    const adding = store.add(aNote("c", { createdAt: 1 }));
    expect(shownIds()).toEqual(["b", "c"]);

    await expect(removing).rejects.toThrow("Disk error");
    await adding;
    expect(shownIds()).toEqual(["a", "b", "c"]);
  });

  it("patches one note or several", async () => {
    const { database, store } = await opened([aNote("a"), aNote("b")]);
    const send = (note: DevNote): DevNote => ({
      ...note,
      sent: { at: 1, feedbackId: "feedback_1" },
    });
    expect(unsentNoteCount(store.getSnapshot())).toBe(2);
    await store.patch("a", send);
    expect(unsentNoteCount(store.getSnapshot())).toBe(1);
    await store.patch(["a", "b"], send);
    expect(unsentNoteCount(store.getSnapshot())).toBe(0);
    expect(database.patch).toHaveBeenNthCalledWith(1, ["a"], send);
  });

  it("says why the notes could not be opened", async () => {
    const { database, store } = setup();
    database.load.mockRejectedValue(new Error("Blocked"));
    store.subscribe(() => undefined);
    await vi.waitFor(() =>
      expect(store.getSnapshot()).toMatchObject({
        error: "Blocked",
        notes: [],
        status: "failed",
      })
    );
  });

  it("tracks what is happening to a note until it is over", async () => {
    const { store } = await opened([aNote("a")]);
    store.setActivity("a", "sending");
    expect(store.getSnapshot().activity).toEqual({ a: "sending" });
    store.setActivity("a", null);
    expect(store.getSnapshot().activity).toEqual({});
  });
});
