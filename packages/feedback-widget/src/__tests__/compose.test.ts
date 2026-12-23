import { afterEach, describe, expect, it, vi } from "vitest";
import {
  button,
  cleanUp,
  openBoard,
  refuse,
  stubBoard,
  submit,
} from "./board-harness";
import { typeInto } from "./survey-harness";

const CREATE = "/api/v1/feedback/create";
const UPLOAD = "/api/v1/feedback/screenshot/upload-url";

const title = (root: ShadowRoot) =>
  root.querySelector<HTMLInputElement>("#idea-title");
const details = (root: ShadowRoot) =>
  root.querySelector<HTMLTextAreaElement>("#details");

const write = async (config?: Parameters<typeof openBoard>[0]) => {
  const board = await openBoard(config);
  button(board.root, "Share an idea").click();
  typeInto(title(board.root), "Offline mode");
  typeInto(details(board.root), "Trains have no network.");
  return board;
};

const attach = (root: ShadowRoot, ...files: File[]) => {
  const input = root.querySelector<HTMLInputElement>('input[type="file"]');
  if (!input) {
    throw new Error("No way to add a picture");
  }
  Object.defineProperty(input, "files", { configurable: true, value: files });
  Object.defineProperty(input, "value", { value: "", writable: true });
  input.dispatchEvent(new Event("change", { bubbles: true }));
};

const picture = (name = "bug.png", type = "image/png") =>
  new File(["pixels"], name, { type });

afterEach(cleanUp);

describe("sharing an idea", () => {
  it("shows that it is on its way, then what happens next", async () => {
    const answered: { with?: (response: Response) => void } = {};
    const { requestsTo } = stubBoard({
      [CREATE]: () =>
        new Promise<Response>((resolve) => {
          answered.with = resolve;
        }),
    });
    const onFeedbackCreated = vi.fn();
    const { root } = await write({ onFeedbackCreated });

    submit(root);
    expect(button(root, "Sending").disabled).toBe(true);
    await vi.waitFor(() => expect(answered.with).toBeDefined());
    answered.with?.(Response.json({ feedbackId: "fb_new", isApproved: false }));

    await vi.waitFor(() =>
      expect(root.querySelector('[role="status"]')?.textContent).toContain(
        "It goes on the public board after a quick check."
      )
    );
    expect(onFeedbackCreated).toHaveBeenCalledWith({
      id: "fb_new",
      title: "Offline mode",
    });
    expect(requestsTo(CREATE)[0]?.body).toMatchObject({
      context: { url: `${window.location.origin}/` },
      description: "Trains have no network.",
      source: "widget",
      title: "Offline mode",
    });
  });

  it("says that the team reads it first where it does", async () => {
    stubBoard({
      "/api/v1/widget/config": () =>
        Response.json({ isPublic: true, needsApproval: true }),
    });
    const { root } = await write();
    submit(root);
    await vi.waitFor(() =>
      expect(root.querySelector(".sent-text")?.textContent).toContain(
        "once the team approves it"
      )
    );
  });

  it("says how much room is left near the end of a title", async () => {
    stubBoard();
    const { root } = await write();
    expect(title(root)?.maxLength).toBe(100);
    expect(root.querySelector("#title-left")).toBeNull();

    typeInto(title(root), "a".repeat(88));
    expect(root.querySelector("#title-left")?.textContent).toBe(
      "12 characters left"
    );
    expect(title(root)?.getAttribute("aria-describedby")).toBe("title-left");
  });

  it("works without signing in, unless the team asks for it", async () => {
    stubBoard();
    const open = await write({ userToken: undefined });
    submit(open.root);
    await vi.waitFor(() =>
      expect(open.root.textContent).toContain("Idea sent")
    );
    cleanUp();

    stubBoard({
      "/api/v1/widget/config": () =>
        Response.json({ isPublic: true, widget: { whoCanPost: "signed" } }),
    });
    const { root } = await openBoard({
      loginUrl: "https://example.com/login?to={url}",
      userToken: undefined,
    });
    button(root, "Share an idea").click();
    expect(root.querySelector("form")).toBeNull();
    expect(button(root, "Sign in")).toBeDefined();
  });

  it("points at what is missing", async () => {
    const { requestsTo } = stubBoard();
    const { root } = await openBoard();
    button(root, "Share an idea").click();
    expect(root.activeElement).toBe(title(root));

    submit(root);
    expect(title(root)?.getAttribute("aria-invalid")).toBe("true");
    typeInto(title(root), "Offline mode");
    submit(root);
    expect(details(root)?.getAttribute("aria-invalid")).toBe("true");
    expect(requestsTo(CREATE)).toHaveLength(0);
  });

  it("keeps every word when it fails, and after a look at the list", async () => {
    stubBoard({ [CREATE]: refuse(400, "Title is too long") });
    const { root } = await write();

    submit(root);
    await vi.waitFor(() =>
      expect(root.querySelector('[role="alert"]')?.textContent).toBe(
        "Title is too long"
      )
    );
    button(root, "Back").click();
    button(root, "Share an idea").click();

    expect(title(root)?.value).toBe("Offline mode");
    expect(details(root)?.value).toBe("Trains have no network.");
  });

  it("never takes the cursor out of the details for a suggestion", async () => {
    stubBoard({
      "/api/v1/feedback/similar": () =>
        Response.json([{ _id: "fb_7", title: "Work offline", voteCount: 9 }]),
    });
    const { root } = await write();
    const field = details(root);
    field?.focus();

    await vi.waitFor(() =>
      expect(root.querySelector(".similar")).not.toBeNull()
    );
    expect(root.activeElement).toBe(field);
    expect(details(root)).toBe(field);

    typeInto(title(root), "App");
    expect(root.querySelector(".similar")).toBeNull();
    expect(root.activeElement).toBe(field);
  });

  it("suggests the same idea before it is written twice", async () => {
    stubBoard({
      "/api/v1/feedback/item": () =>
        Response.json({
          commentCount: 0,
          createdAt: 1,
          description: "",
          id: "fb_7",
          status: "planned",
          title: "Work offline",
          voteCount: 9,
        }),
      "/api/v1/feedback/similar": () =>
        Response.json([
          {
            _id: "fb_7",
            status: "planned",
            title: "Work offline",
            voteCount: 9,
          },
        ]),
    });
    const { root } = await write();

    await vi.waitFor(() =>
      expect(root.textContent).toContain("Did you mean this idea?")
    );
    expect(button(root, "Post a different idea")).toBeDefined();

    root.querySelector<HTMLButtonElement>(".similar-idea")?.click();
    await vi.waitFor(() =>
      expect(root.querySelector("h3")?.textContent).toBe("Work offline")
    );
    button(root, "Back").click();
    expect(title(root)?.value).toBe("Offline mode");
  });
});

describe("pictures", () => {
  it("can be added and taken away, and explains a refusal", async () => {
    stubBoard();
    const { root } = await write();

    attach(root, picture(), picture("notes.pdf", "application/pdf"));
    expect(root.querySelectorAll(".file")).toHaveLength(1);
    expect(root.querySelector('[role="alert"]')?.textContent).toContain(
      "notes.pdf isn’t a picture"
    );

    button(root, "Remove bug.png").click();
    expect(root.querySelector(".file")).toBeNull();
  });

  it("can be sent again when only they were lost", async () => {
    let isDown = true;
    const { requestsTo } = stubBoard({
      "/api/v1/feedback/screenshot/save": () => Response.json({ id: "s1" }),
      "/files": () => Response.json({ storageId: "file_1" }),
      [UPLOAD]: () =>
        isDown
          ? Response.json({ error: "Down" }, { status: 500 })
          : Response.json({ uploadUrl: "https://api.reflet.test/files" }),
    });
    const { root } = await write();
    attach(root, picture());
    submit(root);

    await vi.waitFor(() =>
      expect(root.textContent).toContain("One picture wasn’t uploaded.")
    );
    isDown = false;
    button(root, "Try again").click();
    await vi.waitFor(() =>
      expect(root.textContent).not.toContain("wasn’t uploaded")
    );
    expect(requestsTo(CREATE)).toHaveLength(1);
    expect(
      requestsTo("/api/v1/feedback/screenshot/save")[0]?.body
    ).toMatchObject({ feedbackId: "fb_new", storageId: "file_1" });
  });

  it("are not offered when the team turned them off", async () => {
    stubBoard({
      "/api/v1/widget/config": () =>
        Response.json({ isPublic: true, widget: { allowScreenshots: false } }),
    });
    const { root } = await write();

    expect(root.querySelector('input[type="file"]')).toBeNull();
  });
});
