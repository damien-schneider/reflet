import { act, cleanup, render } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { RefletFeedback } from "../widget";
import { click, launcher, shadow } from "./mounted-widget";

const LAUNCHER_HEIGHT = 44;

/** What the script of the live chat leaves on the page. */
const chatOnPage = () => {
  const host = document.createElement("div");
  document.body.append(host);
  window.__refletCorners = [
    {
      covers: null,
      height: LAUNCHER_HEIGHT,
      host,
      kind: "chat",
      side: "right",
    },
  ];
  return host;
};

const settled = () =>
  act(() => new Promise<void>((resolve) => setTimeout(resolve)));

const lift = () => {
  const { host } = shadow();
  return host instanceof HTMLElement
    ? host.style.getPropertyValue("--rf-lift")
    : null;
};

beforeEach(() => {
  vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockReturnValue(
    LAUNCHER_HEIGHT
  );
});

afterEach(() => {
  cleanup();
  document.body.replaceChildren();
  window.__refletCorners = undefined;
  vi.restoreAllMocks();
});

it("waits above the live chat, and hides it while its panel is open", async () => {
  const chat = chatOnPage();
  render(<RefletFeedback devtools={false} publicKey="fb_pub_test" />);
  await settled();
  expect(lift()).toBe("56px");

  click(launcher());
  await settled();
  expect(chat.hasAttribute("data-covered")).toBe(true);
});

it("keeps to itself in another corner", async () => {
  chatOnPage();
  render(
    <RefletFeedback
      devtools={false}
      position="bottom-left"
      publicKey="fb_pub_test"
    />
  );
  await settled();
  expect(lift()).toBe("0px");
});

it("leaves the stack at the bottom alone when it waits at the top", async () => {
  const chat = chatOnPage();
  render(
    <RefletFeedback
      devtools={false}
      position="top-right"
      publicKey="fb_pub_test"
    />
  );
  await settled();
  expect(lift()).toBe("");
  expect(chat.style.getPropertyValue("--rf-lift")).toBe("0px");
});
