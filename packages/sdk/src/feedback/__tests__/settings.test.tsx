import { act, cleanup, render, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import type { RefletFeedbackProps } from "../types";
import { SDK_VERSION } from "../types";
import { RefletFeedback } from "../widget";
import {
  click,
  launcher,
  messageField,
  shadow,
  widget,
} from "./mounted-widget";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

/** Answers the one question the widget asks when it mounts. */
function answerConfig(body: object, status = 200) {
  const asked = vi.fn((_input: RequestInfo | URL) =>
    Promise.resolve(Response.json(body, { status }))
  );
  vi.stubGlobal("fetch", asked);
  return asked;
}

async function mountSettled(props: RefletFeedbackProps = {}) {
  const view = render(
    <RefletFeedback captureOnOpen={false} publicKey="fb_pub_test" {...props} />
  );
  await waitFor(() =>
    expect(shadow().querySelector('.root[data-settling="true"]')).toBeNull()
  );
  return view;
}

const root = () => shadow().querySelector(".root");

it("asks for the team's settings once, with the version it runs", async () => {
  const asked = answerConfig({});
  const view = await mountSettled({ baseUrl: "https://api.test/" });
  view.rerender(
    <RefletFeedback
      baseUrl="https://api.test/"
      captureOnOpen={false}
      publicKey="fb_pub_test"
    />
  );
  expect(asked).toHaveBeenCalledTimes(1);
  expect(asked.mock.calls[0]?.[0]).toBe(
    `https://api.test/api/v1/widget/config?sdkVersion=${SDK_VERSION}`
  );
});

it("holds the launcher back until it knows where it goes", async () => {
  answerConfig({ widget: { position: "bottom-left" } });
  render(<RefletFeedback captureOnOpen={false} publicKey="fb_pub_test" />);
  expect(root()?.getAttribute("data-settling")).toBe("true");
  await waitFor(() =>
    expect(root()?.getAttribute("data-settling")).toBe("false")
  );
  expect(root()?.getAttribute("data-position")).toBe("bottom-left");
});

it("wears the word, the shape and the color the team chose", async () => {
  answerConfig({
    primaryColor: "#0055ff",
    widget: { label: "Tell us", launcher: "icon" },
  });
  await mountSettled();
  expect(launcher().getAttribute("aria-label")).toBe("Tell us");
  expect(launcher().textContent).toBe("");
  const { host } = shadow();
  expect(
    host instanceof HTMLElement && host.style.getPropertyValue("--rf-action")
  ).toBe("#0055ff");
});

it("lets a prop win over the settings", async () => {
  answerConfig({ widget: { label: "Tell us", position: "bottom-left" } });
  await mountSettled({ labels: { trigger: "Help" }, position: "top-right" });
  expect(launcher().textContent).toBe("Help");
  expect(root()?.getAttribute("data-position")).toBe("top-right");
});

it("shows nothing once the team turned it off", async () => {
  answerConfig({ widget: { enabled: false } });
  render(
    <RefletFeedback
      devtools={false}
      publicKey="fb_pub_test"
      renderTrigger={(props) => <button {...props}>Report</button>}
    />
  );
  await waitFor(() =>
    expect(document.querySelector("[data-reflet-widget]")).toBeNull()
  );
  expect(document.querySelector("button")).toBeNull();
});

it("says why in the console, and stays away, when the key is refused", async () => {
  const report = vi.spyOn(console, "error").mockReturnValue();
  answerConfig({ error: "Invalid API key" }, 401);
  render(<RefletFeedback publicKey="fb_pub_wrong" />);
  await waitFor(() =>
    expect(document.querySelector("[data-reflet-widget]")).toBeNull()
  );
  expect(report).toHaveBeenCalledWith(
    "[Reflet] The feedback widget is off: Invalid API key"
  );
});

it("works with its defaults when Reflet cannot be reached", async () => {
  vi.stubGlobal("fetch", () => Promise.reject(new TypeError("offline")));
  await mountSettled();
  expect(launcher().textContent).toBe("Feedback");
  click(launcher());
  expect(messageField()).toBeDefined();
});

it("offers no picture and no pointing when the team does not want them", async () => {
  answerConfig({ widget: { allowScreenshots: false } });
  await mountSettled({ captureOnOpen: true });
  click(launcher());
  expect(widget().queryByText("Attach a screenshot")).toBeNull();
  expect(widget().queryByText("Point at an element")).toBeNull();
  expect(shadow().querySelector(".attachments")).toBeNull();
});

it("tells a visitor to sign in when the team only takes signed reports", async () => {
  answerConfig({ widget: { whoCanPost: "signed" } });
  await mountSettled();
  click(launcher());
  expect(widget().getByText("Sign in to send feedback")).toBeDefined();
  expect(shadow().querySelector("textarea")).toBeNull();

  cleanup();
  await mountSettled({ userToken: "signed.by.server" });
  click(launcher());
  expect(messageField()).toBeDefined();
});

it("keeps a hidden launcher hidden, except to give a draft back", async () => {
  answerConfig({ widget: { launcher: "hidden" } });
  await mountSettled({ hotkey: "alt+f" });
  expect(shadow().querySelector(".launcher")).toBeNull();
  const pressHotkey = () =>
    act(() => {
      document.dispatchEvent(
        new KeyboardEvent("keydown", { altKey: true, code: "KeyF", key: "f" })
      );
    });
  pressHotkey();
  click(widget().getByRole("button", { name: "Minimize feedback" }));
  expect(launcher().textContent).toBe("Resume feedback");
});

it("shows whose panel it is, and leaves the badge out for those who paid", async () => {
  answerConfig({
    hideBranding: true,
    workspace: { logo: null, name: "Acme", slug: "acme" },
  });
  await mountSettled();
  click(launcher());
  expect(shadow().querySelector(".logo")?.textContent).toBe("A");
  expect(
    widget().queryByRole("link", { name: "Powered by Reflet" })
  ).toBeNull();
});
