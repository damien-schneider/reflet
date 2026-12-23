import {
  act,
  cleanup,
  fireEvent,
  render,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FeedbackDialog } from "../react-feedback-dialog";
import type { FeedbackDialogProps } from "../react-feedback-dialog-types";
import { dialog, dialogRoot } from "./opened-dialog";

let answerPost: () => Response;
const request = vi.fn((_url: string, init?: RequestInit) =>
  Promise.resolve(init?.method === "POST" ? answerPost() : Response.json({}))
);

const sentFeedback = () =>
  request.mock.calls
    .filter(([, init]) => init?.method === "POST")
    .map(([, init]): unknown => JSON.parse(String(init?.body)));

beforeEach(() => {
  answerPost = () => Response.json({ feedbackId: "feedback_1" });
  vi.stubGlobal("fetch", request);
});

afterEach(() => {
  cleanup();
  request.mockClear();
  vi.unstubAllGlobals();
});

function openDialog(props: Partial<FeedbackDialogProps> = {}) {
  render(
    <FeedbackDialog
      onOpenChange={vi.fn()}
      open={true}
      publicKey="pk"
      {...props}
    />
  );
}

const type = (label: string, value: string) =>
  fireEvent.change(dialog().getByLabelText(label), { target: { value } });

const submit = () =>
  act(async () => {
    const form = dialog().getByLabelText("Feedback title").closest("form");
    if (form) {
      fireEvent.submit(form);
    }
  });

/** Unlike a submitted form, a pressed button has the browser check the fields. */
const pressSend = () =>
  act(async () => {
    fireEvent.click(dialog().getByRole("button", { name: "Send feedback" }));
  });

describe("the feedback dialog’s form", () => {
  it("sends the title, the details and an anonymous visitor’s email", async () => {
    const onSubmit = vi.fn();
    openDialog({ onSubmit });
    type("Feedback title", " Export is empty ");
    type("Feedback description", "The CSV has no rows");
    type("Email", "ada@example.com");
    await submit();

    expect(sentFeedback()).toEqual([
      expect.objectContaining({
        contactEmail: "ada@example.com",
        description: "The CSV has no rows",
        title: "Export is empty",
      }),
    ]);
    expect(onSubmit).toHaveBeenCalledWith({ feedbackId: "feedback_1" });
    expect(dialog().getByText("Feedback sent")).toBeTruthy();
  });

  it("leaves the address out when the email field is empty", async () => {
    openDialog();
    type("Feedback title", "Export");
    await submit();
    expect(sentFeedback()).toEqual([
      { description: "No additional details provided.", title: "Export" },
    ]);
  });

  it("asks for a whole address before it sends anything", async () => {
    openDialog();
    type("Feedback title", "Export");
    type("Email", "marc@gmail");
    await pressSend();
    expect(sentFeedback()).toEqual([]);

    type("Email", "marc@gmail.com");
    await pressSend();
    expect(sentFeedback()).toMatchObject([{ contactEmail: "marc@gmail.com" }]);
  });

  it("does not ask an identified user for an email", () => {
    openDialog({ user: { email: "ada@example.com", id: "ada" } });
    expect(dialog().queryByLabelText("Email")).toBeNull();
  });

  it("asks for a title instead of sending without one", async () => {
    openDialog({ labels: { required: "Give it a title" } });
    type("Feedback title", "   ");
    await submit();
    expect(dialog().getByText("Give it a title")).toBeTruthy();
    expect(sentFeedback()).toEqual([]);

    type("Feedback title", "Export");
    expect(dialog().queryByText("Give it a title")).toBeNull();
  });

  it("keeps what was typed and says why sending failed", async () => {
    answerPost = () =>
      Response.json({ error: "Too many requests" }, { status: 429 });
    openDialog();
    type("Feedback title", "Export");
    await submit();
    await waitFor(() =>
      expect(dialog().getByText("Too many requests")).toBeTruthy()
    );
    expect(dialog().getByLabelText("Feedback title")).toHaveProperty(
      "value",
      "Export"
    );
  });

  it("thanks a bot that filled the hidden field and sends nothing", async () => {
    openDialog();
    type("Feedback title", "Cheap watches");
    const trap = dialogRoot().querySelector('input[name="website"]');
    if (trap) {
      fireEvent.change(trap, { target: { value: "https://spam.test" } });
    }
    await submit();
    expect(dialog().getByText("Feedback sent")).toBeTruthy();
    expect(sentFeedback()).toEqual([]);
  });
});
