import { describe, expect, it } from "vitest";
import type { Edits } from "@/lib/draft-changes";
import {
  editsAfter,
  editsSince,
  NO_EDITS,
  readEdits,
} from "@/lib/draft-changes";

interface Text {
  message: string;
  title: string;
}

const LIVE: Text = { message: "On it.", title: "Slow" };
const EDITED: Edits<Text> = {
  from: { title: "Slow" },
  to: { title: "Slow reports" },
};

describe("edits over a record that others change too", () => {
  it("remember what a field said when somebody began on it", () => {
    expect(editsAfter(NO_EDITS, { title: "Slow reports" }, LIVE)).toEqual(
      EDITED
    );
    expect(
      editsAfter(EDITED, { title: "Slow!" }, { ...LIVE, title: "Fixed" })
    ).toEqual({ from: { title: "Slow" }, to: { title: "Slow!" } });
  });

  it("let go of a field that is typed back", () => {
    expect(
      editsAfter(EDITED, { title: "Slow" }, { ...LIVE, title: "Fixed" })
    ).toEqual(NO_EDITS);
  });

  it("show the record in every other field", () => {
    const live = { message: "Fixed.", title: "Fixed" };
    expect(readEdits(EDITED, live)).toEqual({
      opened: { message: "Fixed.", title: "Slow" },
      values: { message: "Fixed.", title: "Slow reports" },
    });
  });

  it("keep only what was typed since a save", () => {
    const sent = { ...LIVE, title: "Slow reports" };
    expect(editsSince(EDITED, sent, LIVE)).toEqual(NO_EDITS);
    const typedOn = editsAfter(EDITED, { title: "Slow reports now" }, LIVE);
    expect(editsSince(typedOn, sent, LIVE)).toEqual({
      from: { title: "Slow reports" },
      to: { title: "Slow reports now" },
    });
  });
});

describe("edits of a list of picks", () => {
  const live = { events: ["asked", "moved"] };
  const picked = editsAfter(
    NO_EDITS,
    { events: ["asked", "moved", "answered"] },
    live
  );

  it("keep what a teammate picked or took out meanwhile", () => {
    const now = { events: ["moved", "linked"] };
    expect(readEdits(picked, now).values).toEqual({
      events: ["moved", "linked", "answered"],
    });
  });

  it("take a pick back, whoever made it", () => {
    const now = { events: ["asked", "moved", "linked"] };
    const edits = editsAfter(picked, { events: ["asked", "answered"] }, now);
    expect(readEdits(edits, now).values).toEqual({
      events: ["asked", "answered"],
    });
  });

  it("are none when the same are picked in another order", () => {
    expect(editsAfter(NO_EDITS, { events: ["moved", "asked"] }, live)).toEqual(
      NO_EDITS
    );
  });
});

describe("edits of records in a record", () => {
  const chat = { greeting: "Hi", line: "We answer soon" };
  const live = { chats: { one: chat }, label: "Feedback" };
  const edits = editsAfter(
    NO_EDITS,
    { chats: { one: { ...chat, greeting: "Hello" } } },
    live
  );

  it("follow the other fields, and the other records", () => {
    const now = {
      chats: { one: { ...chat, line: "Back on Monday" }, two: chat },
      label: "Feedback",
    };
    expect(readEdits(edits, now).values.chats).toEqual({
      one: { greeting: "Hello", line: "Back on Monday" },
      two: chat,
    });
  });

  it("go with a record that was deleted", () => {
    const now = { chats: {}, label: "Feedback" };
    expect(readEdits(edits, now).values).toEqual(now);
  });

  it("never take a teammate's change for one of their own", () => {
    const first = { ...live, chats: { one: { ...chat, line: "Monday" } } };
    const more = editsAfter(
      edits,
      { chats: { one: { greeting: "Hello you", line: "Monday" } } },
      first
    );
    const second = { ...live, chats: { one: { ...chat, line: "Tuesday" } } };
    expect(readEdits(more, second).values.chats).toEqual({
      one: { greeting: "Hello you", line: "Tuesday" },
    });
  });
});
