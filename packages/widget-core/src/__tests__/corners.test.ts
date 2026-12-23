import { beforeEach, describe, expect, it, vi } from "vitest";
import type { WidgetKind } from "../dom/corners";
import type { WidgetHost } from "../dom/host";
import { createHost } from "../dom/host";

const LAUNCHER_HEIGHT = 44;

/** The page hears about a change of a widget a moment later. */
const settled = () => new Promise<void>((resolve) => setTimeout(resolve));

const put = async (host: WidgetHost, markup: string): Promise<void> => {
  host.view.innerHTML = markup;
  await settled();
};

const load = async (
  kind: WidgetKind,
  markup = `<button class="launcher right">Open</button>`
): Promise<WidgetHost> => {
  const host = createHost({ css: "", id: kind, kind });
  await put(host, markup);
  return host;
};

const liftOf = ({ element }: WidgetHost): string =>
  element.style.getPropertyValue("--rf-lift");

const isCovered = ({ element }: WidgetHost): boolean =>
  element.hasAttribute("data-covered");

beforeEach(() => {
  document.body.replaceChildren();
  vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockReturnValue(
    LAUNCHER_HEIGHT
  );
});

describe("widgets in the same corner", () => {
  it.each([
    ["the chat first", ["chat", "feedback", "changelog"]],
    ["the chat last", ["changelog", "feedback", "chat"]],
  ] as const)("stack the same way with %s", async (_, order) => {
    const lifts: Record<string, string> = {};
    const hosts: WidgetHost[] = [];
    for (const kind of order) {
      hosts.push(await load(kind));
    }
    for (const host of hosts) {
      lifts[host.element.id] = liftOf(host);
    }
    expect(lifts).toEqual({
      changelog: "112px",
      chat: "0px",
      feedback: "56px",
    });
  });

  it("keep to the edge when they are on different sides", async () => {
    await load("chat");
    const feedback = await load(
      "feedback",
      `<button class="launcher left">Feedback</button>`
    );
    expect(liftOf(feedback)).toBe("0px");
  });

  it("take the place of one that leaves", async () => {
    const chat = await load("chat");
    const feedback = await load("feedback");
    expect(liftOf(feedback)).toBe("56px");
    chat.remove();
    expect(liftOf(feedback)).toBe("0px");
  });
});

describe("an open panel", () => {
  it("hides what waits under it, and gives the place back", async () => {
    const chat = await load("chat");
    const feedback = await load("feedback");
    const elsewhere = await load(
      "changelog",
      `<section class="card left">New</section>`
    );

    await put(chat, `<section class="panel floating right">Chat</section>`);
    expect(isCovered(feedback)).toBe(true);
    expect(isCovered(elsewhere)).toBe(false);
    // A phone has room for one thing at a time.
    expect(elsewhere.element.hasAttribute("data-crowded")).toBe(true);

    await put(chat, `<button class="launcher right">Open</button>`);
    expect(isCovered(feedback)).toBe(false);
    expect(liftOf(feedback)).toBe("56px");
  });

  it("leaves its own button able to take the focus when it closes", async () => {
    const chat = await load("chat");
    await load("feedback");
    await put(chat, `<section class="panel floating right">Chat</section>`);
    // What closing does, before the page hears of it.
    chat.view.innerHTML = `<button class="launcher right">Open</button>`;
    expect(isCovered(chat)).toBe(false);
    expect(chat.element.hasAttribute("data-crowded")).toBe(false);
  });

  it("hides everything when it is in the middle of the page", async () => {
    const chat = await load("chat");
    const feedback = await load("feedback");
    const survey = document.createElement("div");
    survey.className = "rfs-layer";
    survey.dataset.position = "center";
    feedback.root.append(survey);
    await settled();
    expect([isCovered(chat), isCovered(feedback)]).toEqual([true, true]);
  });
});

it("leaves a widget inside an element of the page alone", async () => {
  document.body.innerHTML = "<section></section>";
  const target = document.querySelector("section");
  const inline = createHost({ css: "", id: "in", kind: "feedback", target });
  await put(inline, `<section class="panel inline">Ideas</section>`);
  const chat = await load("chat");
  expect([liftOf(inline), isCovered(chat)]).toEqual(["", false]);
});
