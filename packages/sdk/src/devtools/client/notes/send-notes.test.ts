import { beforeEach, expect, it, vi } from "vitest";
import { reportFailure } from "../notices";
import type { BoardCall } from "../route/dev-route";
import { sendNotesToBoard } from "./send-notes";
import type { DevNote } from "./store/dev-note";
import { noteStore } from "./store/note-store";

vi.mock("../notices", () => ({ reportFailure: vi.fn() }));

const board = vi.hoisted((): { notes: DevNote[] } => ({ notes: [] }));

vi.mock("./store/note-store", () => ({
  noteStore: {
    getSnapshot: () => ({ notes: board.notes }),
    patch: (id: string, change: (note: DevNote) => DevNote) => {
      board.notes = board.notes.map((note) =>
        note.id === id ? change(note) : note
      );
      return Promise.resolve();
    },
    readCloseUp: () => Promise.resolve(null),
    setActivity: vi.fn(),
  },
}));

const note = (id: string, createdAt: number): DevNote => ({
  capturedContext: { url: "http://localhost:3000/" },
  createdAt,
  id,
  note: `Note ${id}`,
  selection: {
    componentStack: [],
    html: "<button></button>",
    label: "Save",
    rect: { height: 0, width: 0, x: 0, y: 0 },
    selector: "button",
  },
  source: null,
});

/** The test decides when each request ends, and whether it works. */
function slowBoard() {
  const asked: string[] = [];
  const waiting: { fail: (error: Error) => void; finish: () => void }[] = [];
  const call: BoardCall = async (_path, options) => {
    asked.push(JSON.stringify(options));
    await new Promise<void>((resolve, reject) => {
      waiting.push({ fail: reject, finish: resolve });
    });
    return JSON.parse('{"feedbackId":"request"}');
  };
  const next = async ({ works }: { works: boolean }) => {
    await vi.waitFor(() => expect(waiting).not.toHaveLength(0));
    const request = waiting.shift();
    if (works) {
      request?.finish();
    } else {
      request?.fail(new Error("offline"));
    }
    return asked.at(-1);
  };
  return { asked, call, next };
}

beforeEach(() => {
  vi.clearAllMocks();
  board.notes = [note("second", 2), note("first", 1)];
});

it("adds the notes one by one, in the order they were taken", async () => {
  const { call, next } = slowBoard();
  const sending = sendNotesToBoard(board.notes, call);
  expect(noteStore.setActivity).toHaveBeenCalledWith("second", "sending");
  expect(await next({ works: true })).toContain("Note first");
  expect(await next({ works: true })).toContain("Note second");
  await sending;
  expect(board.notes.every(({ sent }) => sent !== undefined)).toBe(true);
});

it("adds a note once, however often somebody asks for it", async () => {
  const { asked: requests, call, next } = slowBoard();
  const [, first] = board.notes;
  const asked = first ? [first] : [];
  const failed = sendNotesToBoard(asked, call);
  await next({ works: false });
  await failed;

  const [failure] = vi.mocked(reportFailure).mock.calls;
  failure?.[2]?.();
  const again = sendNotesToBoard(asked, call);
  await next({ works: true });
  await again;
  expect(requests).toHaveLength(2);
});

it("goes on with the others when one does not get there", async () => {
  const { call, next } = slowBoard();
  const sending = sendNotesToBoard(board.notes, call);
  await next({ works: false });
  expect(await next({ works: true })).toContain("Note second");
  await sending;
  expect(reportFailure).toHaveBeenCalledOnce();
});
