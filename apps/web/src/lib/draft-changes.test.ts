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
