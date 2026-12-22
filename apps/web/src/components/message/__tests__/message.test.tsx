import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Attachment } from "@/components/message/attachment-list";
import { AttachmentList } from "@/components/message/attachment-list";
import { Message } from "@/components/message/message";
import { MessageDelivery } from "@/components/message/message-delivery";
import { MessageList } from "@/components/message/message-list";
import { MessageTime } from "@/components/message/message-time";

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const NOW = new Date(2026, 5, 17, 15, 0).getTime();
const MAYA = { name: "Maya Chen" };

const file = (attachment: Partial<Attachment>): Attachment => ({
  contentType: "application/pdf",
  filename: "invoice.pdf",
  url: "https://files.example.com/invoice.pdf",
  ...attachment,
});

describe("MessageTime", () => {
  beforeEach(() => {
    vi.useFakeTimers({ now: NOW });
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("grows older while the page stays open", () => {
    render(<MessageTime sentAt={NOW - 5 * MINUTE} />);
    expect(screen.getByText("5m")).toBeInTheDocument();
    act(() => {
      vi.advanceTimersByTime(3 * MINUTE);
    });
    expect(screen.getByText("8m")).toBeInTheDocument();
  });

  it("renders the day on the server, which has no clock of the reader", () => {
    const html = renderToString(<MessageTime sentAt={NOW - 2 * HOUR} />);
    expect(html).toContain("Jun 17");
    expect(html).not.toContain("2h");
  });
});

describe("Message", () => {
  it("says who wrote it, for whom, and when", () => {
    render(
      <Message affiliation="Acme team" author={MAYA} time="2h" tone="team">
        It is planned for January.
      </Message>
    );
    const message = screen.getByRole("article", {
      name: "Message from Maya Chen",
    });
    expect(message).toHaveTextContent("Acme team, 2h");
    expect(message).toHaveTextContent("It is planned for January.");
  });

  it("marks a note as private before its text", () => {
    render(
      <Message author={MAYA} hiddenFrom="Sofia" time="1h" tone="note">
        She renews in February.
      </Message>
    );
    expect(
      screen.getByRole("article", { name: "Team note from Maya Chen" })
    ).toHaveTextContent(/hidden from Sofia, 1h.*She renews in February\./);
  });

  it("opens the person card from one tab stop", async () => {
    render(
      <Message author={MAYA} card={<p>Card</p>}>
        Hello
      </Message>
    );
    await userEvent.click(
      screen.getByRole("button", { name: "About Maya Chen" })
    );
    expect(await screen.findByText("Card")).toBeInTheDocument();
  });
});

describe("MessageDelivery", () => {
  it("offers to try again only after a failure", async () => {
    const onRetry = vi.fn();
    const { rerender } = render(
      <MessageDelivery
        detail="Emailed to Sofia"
        onRetry={onRetry}
        state="sent"
      />
    );
    expect(screen.getByText("Emailed to Sofia")).toBeInTheDocument();
    expect(screen.queryByRole("button")).toBeNull();
    rerender(<MessageDelivery onRetry={onRetry} state="failed" />);
    expect(screen.getByRole("alert")).toHaveTextContent("Not sent.");
    await userEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(onRetry).toHaveBeenCalledOnce();
  });
});

describe("MessageList", () => {
  beforeEach(() => {
    vi.useFakeTimers({ now: NOW, toFake: ["Date"] });
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("puts a day between messages and announces new ones", () => {
    render(
      <MessageList
        items={[
          { id: "a", sentAt: NOW - 26 * HOUR },
          { id: "b", sentAt: NOW - 2 * HOUR },
          { id: "c", sentAt: NOW },
        ]}
        label="Conversation with Sofia"
      >
        {(item) => <p>{`Message ${item.id}`}</p>}
      </MessageList>
    );
    expect(
      screen.getByRole("log", { name: "Conversation with Sofia" })
    ).toHaveTextContent("YesterdayMessage aTodayMessage bMessage c");
  });
});

describe("AttachmentList", () => {
  it("loads pictures straight from storage, on any host", () => {
    const url = "http://127.0.0.1:3210/api/storage/6e6b6f03";
    render(
      <AttachmentList
        attachments={[
          file({ contentType: "image/png", filename: "seats.png", url }),
        ]}
      />
    );
    expect(screen.getByRole("img", { name: "seats.png" })).toHaveAttribute(
      "src",
      url
    );
  });

  it("opens files, shows pictures and explains what is missing", () => {
    render(
      <AttachmentList
        attachments={[
          file({}),
          file({
            contentType: "image/png",
            filename: "dark.png",
            url: "https://files.example.com/dark.png",
          }),
          file({ filename: "clip.mp4", skipped: "too_large", url: null }),
        ]}
      />
    );
    expect(screen.getByRole("link", { name: "invoice.pdf" })).toHaveAttribute(
      "href",
      "https://files.example.com/invoice.pdf"
    );
    expect(screen.getByRole("img", { name: "dark.png" })).toBeInTheDocument();
    expect(screen.getByText("Too large to keep")).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /clip/ })).toBeNull();
  });

  it("never draws an SVG, which can run code", () => {
    render(
      <AttachmentList
        attachments={[
          file({ contentType: "image/svg+xml", filename: "logo.svg" }),
        ]}
      />
    );
    expect(screen.queryByRole("img", { name: "logo.svg" })).toBeNull();
  });

  it("removes a file from a draft", async () => {
    const onRemove = vi.fn();
    const draft = file({});
    render(<AttachmentList attachments={[draft]} onRemove={onRemove} />);
    await userEvent.click(
      screen.getByRole("button", { name: "Remove invoice.pdf" })
    );
    expect(onRemove).toHaveBeenCalledWith(draft);
  });
});
