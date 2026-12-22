import { api } from "@reflet/backend/convex/_generated/api";
import { act, renderHook, waitFor } from "@testing-library/react";
import { afterAll, beforeEach, expect, it, vi } from "vitest";
import { useDraftFiles } from "@/features/support/hooks/use-draft-files";
import { toId } from "@/lib/convex-helpers";
import { answer, resetConvex } from "@/testing/fake-convex";

vi.mock("convex/react", () => import("@/testing/fake-convex"));

const picture = (name: string) => new File(["x"], name, { type: "image/png" });

const freed: string[] = [];
let conversations = 0;

const draftFiles = () => {
  conversations += 1;
  const conversationId = toId("supportConversations", `c${conversations}`);
  const organizationId = toId("organizations", "org_1");
  return renderHook(() => useDraftFiles({ conversationId, organizationId }))
    .result;
};

const names = ({ files }: ReturnType<typeof useDraftFiles>) =>
  files.map(({ filename }) => filename);

beforeEach(() => {
  resetConvex();
  answer(
    api.support.uploads.mutations.generateUploadUrl,
    "https://upload.test/file"
  );
  freed.length = 0;
  let made = 0;
  vi.spyOn(URL, "createObjectURL").mockImplementation(() => {
    made += 1;
    return `blob:${made}`;
  });
  vi.spyOn(URL, "revokeObjectURL").mockImplementation((url) => {
    freed.push(url);
  });
  vi.stubGlobal("fetch", async () => Response.json({ storageId: "stored" }));
});
afterAll(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

it("uploads a file at once and frees its preview when it goes", async () => {
  const draft = draftFiles();
  act(() => draft.current.add([picture("a.png"), picture("b.png")]));
  await waitFor(() =>
    expect(draft.current.files.map(({ state }) => state)).toEqual([
      "ready",
      "ready",
    ])
  );

  act(() => draft.current.remove("blob:1"));

  expect(names(draft.current)).toEqual(["b.png"]);
  expect(freed).toEqual(["blob:1"]);
});

it("keeps a file that was added while the message was on its way", async () => {
  const draft = draftFiles();
  act(() => draft.current.add([picture("sent.png")]));
  const sending = draft.current;
  await act(() => sending.finishUploads());
  act(() => draft.current.add([picture("late.png")]));

  act(() => sending.clear());

  expect(names(draft.current)).toEqual(["late.png"]);
  expect(freed).toEqual(["blob:1"]);
});
