import { Toaster, toast } from "@ctrl-ui/react/ui/toast";
import { api } from "@reflet/backend/convex/_generated/api";
import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import { RequestEditor } from "@/features/feedback/request/head/request-editor";
import { detail } from "@/features/feedback/testing/requests";
import type { RequestDetail } from "@/features/feedback/workspace/types";
import { answer, resetConvex, sentTo } from "@/testing/fake-convex";
import { pretendLayout } from "@/testing/fake-layout";

vi.mock("convex/react", () => import("@/testing/fake-convex"));

const UPDATE = api.feedback.mutations.update;

/** The editor, and a way to let a teammate change the request under it. */
const openEditor = () => {
  const onDone = vi.fn();
  const page = (change: Partial<RequestDetail> = {}) => (
    <>
      <RequestEditor isAskedFor onDone={onDone} request={detail(change)} />
      <Toaster />
    </>
  );
  const { rerender } = render(page());
  return {
    onDone,
    teammateSaves: (change: Partial<RequestDetail>) => rerender(page(change)),
  };
};

const title = () =>
  screen.getByRole("textbox", { name: "What do people need?" });

beforeAll(async () => {
  pretendLayout();
  // The editor of the words comes late, and this file waits for it once.
  await import("@/components/ui/tiptap/markdown-editor");
});
beforeEach(resetConvex);
afterEach(() => {
  act(() => toast.dismiss());
});

describe("RequestEditor", () => {
  it("leaves the words alone that a teammate changed meanwhile", async () => {
    const { teammateSaves } = openEditor();
    await userEvent.type(title(), " and emails");
    teammateSaves({ description: "A teammate added this." });
    expect(await screen.findByText("A teammate added this.")).toBeVisible();

    await userEvent.type(title(), "{Enter}");
    expect(sentTo(UPDATE)).toEqual([
      { id: "dark", title: "Dark theme for reports and emails" },
    ]);
  });

  it("puts back what was there right before the save", async () => {
    const { teammateSaves } = openEditor();
    await userEvent.type(title(), " and emails");
    teammateSaves({ title: "Dark mode" });
    await userEvent.type(title(), "{Enter}");
    await userEvent.click(await screen.findByRole("button", { name: "Undo" }));

    expect(sentTo(UPDATE)).toEqual([
      { id: "dark", title: "Dark theme for reports and emails" },
      { id: "dark", title: "Dark mode" },
    ]);
  });

  it("counts a title that was typed back as untouched", async () => {
    const { onDone, teammateSaves } = openEditor();
    await userEvent.type(title(), "s");
    teammateSaves({ title: "Dark mode" });
    await userEvent.type(title(), "{Backspace}");
    expect(title()).toHaveValue("Dark mode");

    await userEvent.type(title(), "{Enter}");
    expect(sentTo(UPDATE)).toEqual([]);
    expect(onDone).toHaveBeenCalledOnce();
  });

  it("saves once when Enter is pressed twice", async () => {
    let finish: () => void = () => undefined;
    const saving = new Promise<RequestDetail["_id"]>((resolve) => {
      finish = () => resolve(detail()._id);
    });
    answer(UPDATE, () => saving);
    const { onDone } = openEditor();
    await userEvent.type(title(), " and emails{Enter}{Enter}");
    expect(sentTo(UPDATE)).toHaveLength(1);

    await act(async () => finish());
    expect(onDone).toHaveBeenCalledOnce();
    expect(await screen.findAllByRole("button", { name: "Undo" })).toHaveLength(
      1
    );
  });
});
