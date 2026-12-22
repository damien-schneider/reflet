import { describe, expect, it } from "vitest";
import { linkify } from "@/features/support/lib/linkify";

const links = (message: string) =>
  linkify(message)
    .filter((part) => part.href)
    .map((part) => part.href);

describe("linkify", () => {
  it("leaves a message without addresses in one piece", () => {
    expect(linkify("Could it follow my Mac settings?")).toEqual([
      { start: 0, text: "Could it follow my Mac settings?" },
    ]);
  });

  it("keeps every character of the message", () => {
    const message = "See https://acme.com/a?b=1, then\nhttps://acme.com.";
    expect(
      linkify(message)
        .map((part) => part.text)
        .join("")
    ).toBe(message);
  });

  it("leaves the punctuation of the sentence out of the address", () => {
    expect(
      links("Look (https://acme.com/docs). Or https://acme.com/x!")
    ).toEqual(["https://acme.com/docs", "https://acme.com/x"]);
  });

  it("keeps brackets that belong to the address", () => {
    expect(links("https://en.wikipedia.org/wiki/Dark_(film)")).toEqual([
      "https://en.wikipedia.org/wiki/Dark_(film)",
    ]);
  });

  it("never links to anything but the web", () => {
    expect(links("javascript:alert(1) and mailto:sofia@northwind.com")).toEqual(
      []
    );
  });
});
