import { beforeEach, describe, expect, it } from "vitest";
import type { Markup } from "../dom/markup";
import { html, trusted } from "../dom/markup";
import { avatar, message, workspaceLogo } from "../dom/parts";
import { patch } from "../dom/patch";

const BREAKOUT = `x" onmouseover="alert(1)" data-x='y<b>`;

const show = (markup: Markup): HTMLElement => {
  const root = document.createElement("div");
  document.body.append(root);
  patch(root, markup);
  return root;
};

beforeEach(() => {
  document.body.innerHTML = "";
});

describe("html", () => {
  it("escapes what people wrote, in text and in attributes", () => {
    const root = show(
      html`<p title="${BREAKOUT}">${BREAKOUT}</p>${[BREAKOUT, html`<i>${1}</i>`]}`
    );
    const paragraph = root.querySelector("p");

    expect(paragraph?.getAttributeNames()).toEqual(["title"]);
    expect(paragraph?.title).toBe(BREAKOUT);
    expect(paragraph?.textContent).toBe(BREAKOUT);
    expect(root.querySelector("b")).toBeNull();
    expect(root.querySelector("i")?.textContent).toBe("1");
  });

  it("prints nothing for a condition that is off", () => {
    expect(html`a${false}${null}${undefined}${""}b${0}`.value).toBe("ab0");
  });

  it("takes trusted markup as it is", () => {
    expect(html`<p>${trusted("<b>ok</b>")}</p>`.value).toBe("<p><b>ok</b></p>");
  });
});

describe("patch", () => {
  const form = (label: string, isBusy: boolean) =>
    html`<label>${label}</label><input id="title" value="" ${isBusy && trusted("disabled")}>${isBusy && html`<p>Sending</p>`}`;

  it("keeps the element people are typing in", () => {
    const root = show(form("Title", false));
    const input = root.querySelector("input");
    if (!input) {
      throw new Error("No field");
    }
    input.focus();
    input.value = "Dark mode";

    patch(root, form("Name", false));

    expect(root.querySelector("input")).toBe(input);
    expect(document.activeElement).toBe(input);
    expect(input.value).toBe("Dark mode");
    expect(root.querySelector("label")?.textContent).toBe("Name");
  });

  it("adds, changes and removes what differs", () => {
    const root = show(form("Title", true));
    expect(root.querySelector("input")?.disabled).toBe(true);
    expect(root.textContent).toContain("Sending");

    patch(root, form("Title", false));
    expect(root.querySelector("input")?.disabled).toBe(false);
    expect(root.textContent).not.toContain("Sending");
  });

  it.each([
    ["comes", false, true],
    ["goes", true, false],
  ])("keeps the field when a row above it %s", (_, before, after) => {
    const write = (hasTeam: boolean) =>
      html`<header>Support</header>${hasTeam && html`<div data-key="team">Maya</div>`}<div class="scroll">Hello</div><form><textarea id="message"></textarea></form>`;
    const root = show(write(before));
    const scroll = root.querySelector(".scroll");
    const field = root.querySelector("textarea");
    field?.focus();

    patch(root, write(after));

    expect(root.querySelector("textarea")).toBe(field);
    expect(root.querySelector(".scroll")).toBe(scroll);
    expect(document.activeElement).toBe(field);
    expect(root.textContent).toBe(after ? "SupportMayaHello" : "SupportHello");
  });

  const write = (rows: ("details" | "similar" | "title")[]) =>
    html`<form>${rows.map((row) =>
      row === "similar"
        ? html`<div class="similar">Did you mean this?</div>`
        : html`<div><label>${row}</label><textarea id="${row}"></textarea></div>`
    )}</form>`;

  it.each([
    [
      "a row of the same kind comes above it",
      write(["title", "details"]),
      write(["title", "similar", "details"]),
    ],
    [
      "a row of the same kind above it goes",
      write(["title", "similar", "details"]),
      write(["title", "details"]),
    ],
    [
      "it moves up",
      write(["title", "similar", "details"]),
      write(["details", "title", "similar"]),
    ],
    ["it moves down", write(["details", "title"]), write(["title", "details"])],
  ])("never takes the focus from a field when %s", (_, before, after) => {
    const root = show(before);
    const field = root.querySelector<HTMLTextAreaElement>("#details");
    field?.focus();

    patch(root, after);

    const rows = [...root.querySelectorAll("form > div")];
    expect(document.activeElement).toBe(field);
    expect(root.querySelector("#details")).toBe(field);
    expect(rows.map(({ textContent }) => textContent)).toEqual(
      [...show(after).querySelectorAll("form > div")].map(
        ({ textContent }) => textContent
      )
    );
  });

  it("puts elements in their new order", () => {
    const list = (keys: string[]) =>
      html`${keys.map((key) => html`<li data-key="${key}">${key}</li>`)}`;
    const root = show(list(["a", "b", "c", "d"]));
    const last = root.lastElementChild;

    patch(root, list(["c", "a", "e", "d"]));

    expect(root.textContent).toBe("caed");
    expect(root.lastElementChild).toBe(last);
  });

  it("does not reuse an element for something else", () => {
    const list = (keys: string[]) =>
      html`<ul>${keys.map((key) => html`<li data-key="${key}">${key}</li>`)}</ul>`;
    const root = show(list(["a", "b", "c"]));
    const [first] = root.querySelectorAll("li");

    patch(root, list(["b", "c"]));

    expect(root.querySelector("li")).not.toBe(first);
    expect(
      [...root.querySelectorAll("li")].map((li) => li.textContent)
    ).toEqual(["b", "c"]);
  });
});

describe("shared parts", () => {
  it("shows an initial for a workspace or a person without a picture", () => {
    expect(show(workspaceLogo({ name: "acme" })).textContent).toBe("A");
    expect(
      show(avatar({ image: "javascript:x", name: null }, 20)).textContent
    ).toBe("?");
    expect(
      show(avatar({ image: "https://a.b/c.png", name: "Maya" }, 20))
        .querySelector("img")
        ?.getAttribute("alt")
    ).toBe("");
  });

  it("announces a failure", () => {
    const root = show(message({ role: "alert", title: "It did not load" }));

    expect(root.querySelector('[role="alert"]')?.textContent).toBe(
      "It did not load"
    );
  });
});
