import { describe, expect, it } from "vitest";
import { readableTextOn } from "../color";
import { announceReply, createAnnouncer } from "../focus";
import type { WidgetMessage } from "../types";

const message = (
  id: string,
  body: string,
  isOwnMessage: boolean
): WidgetMessage => ({
  attachments: [],
  body,
  createdAt: 0,
  id,
  isOwnMessage,
  senderType: isOwnMessage ? "user" : "admin",
});

describe("readableTextOn", () => {
  it("puts black text on light brand colors and white text on dark ones", () => {
    expect(readableTextOn("#facc15")).toBe("#000000");
    expect(readableTextOn("#FFF")).toBe("#000000");
    expect(readableTextOn("#59724b")).toBe("#ffffff");
    expect(readableTextOn("#1e3a8a80")).toBe("#ffffff");
  });

  it("keeps white text when the color is not hex", () => {
    expect(readableTextOn("rgb(250 204 21)")).toBe("#ffffff");
  });
});

describe("reply announcements", () => {
  const mountAnnouncer = () =>
    createAnnouncer(
      document.createElement("div").attachShadow({ mode: "open" })
    );

  it("is a polite status region", () => {
    const announcer = mountAnnouncer();
    expect(announcer.getAttribute("role")).toBe("status");
    expect(announcer.getAttribute("aria-live")).toBe("polite");
  });

  it("reads out only the newest team reply", () => {
    const announcer = mountAnnouncer();
    announceReply(
      announcer,
      [
        message("1", "First reply", false),
        message("2", "Latest reply", false),
        message("3", "Visitor follow-up", true),
      ],
      "Acme"
    );
    expect(announcer.textContent).toBe("Acme: Latest reply");
  });

  it("stays silent when only the visitor wrote", () => {
    const announcer = mountAnnouncer();
    announcer.textContent = "Acme: Earlier reply";
    announceReply(announcer, [message("4", "Hello?", true)], "Acme");
    expect(announcer.textContent).toBe("Acme: Earlier reply");
  });
});
