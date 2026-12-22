import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { AnnotationCanvasContext } from "../../core/annotation-renderer";
import type { Annotation, CapturedImage } from "../../types";
import { DEFAULT_WIDGET_LABELS } from "../../types";
import { Annotator } from "../annotator";

interface FakeContext extends AnnotationCanvasContext {
  calls: string[];
  clearRect: (x: number, y: number, width: number, height: number) => void;
}

let context: FakeContext;
const originalGetContext = HTMLCanvasElement.prototype.getContext;

class FakeImage {
  onload: (() => void) | null = null;
  #src = "";

  get src(): string {
    return this.#src;
  }

  set src(value: string) {
    this.#src = value;
    queueMicrotask(() => this.onload?.());
  }
}

function capture(): CapturedImage {
  return {
    blob: new Blob(["x"], { type: "image/png" }),
    height: 800,
    mimeType: "image/png",
    objectUrl: "blob:capture",
    width: 1280,
  };
}

function mount(overrides: Partial<Parameters<typeof Annotator>[0]> = {}) {
  return render(
    <Annotator
      capture={capture()}
      editor={{ annotations: [], onChange: vi.fn(), onDone: vi.fn() }}
      labels={DEFAULT_WIDGET_LABELS}
      {...overrides}
    />
  );
}

async function flushImageLoad(): Promise<void> {
  await act(async () => {
    await Promise.resolve();
  });
}

beforeEach(() => {
  HTMLDialogElement.prototype.showModal = vi.fn();
  HTMLDialogElement.prototype.close = vi.fn();
  const track =
    (name: string) =>
    (...args: unknown[]) => {
      context.calls.push(`${name}(${args.join(",")})`);
    };

  context = {
    beginPath: track("beginPath"),
    calls: [],
    canvas: { height: 800, width: 1280 },
    clearRect: track("clearRect"),
    closePath: track("closePath"),
    drawImage: track("drawImage"),
    fill: track("fill"),
    fillRect: track("fillRect"),
    fillStyle: "",
    fillText: track("fillText"),
    font: "",
    globalAlpha: 1,
    lineCap: "butt",
    lineJoin: "miter",
    lineTo: track("lineTo"),
    lineWidth: 1,
    moveTo: track("moveTo"),
    restore: track("restore"),
    save: track("save"),
    stroke: track("stroke"),
    strokeRect: track("strokeRect"),
    strokeStyle: "",
    textBaseline: "top",
  };

  Object.defineProperty(HTMLCanvasElement.prototype, "getContext", {
    configurable: true,
    value: () => context,
  });
  vi.stubGlobal("Image", FakeImage);
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  Object.defineProperty(HTMLCanvasElement.prototype, "getContext", {
    configurable: true,
    value: originalGetContext,
  });
});

describe("Annotator", () => {
  it("paints the capture as soon as the image decodes, before any drawing", async () => {
    mount();
    expect(
      context.calls.filter((call) => call.startsWith("drawImage"))
    ).toEqual([]);

    await flushImageLoad();

    expect(
      context.calls.filter((call) => call.startsWith("drawImage")).length
    ).toBeGreaterThan(0);
  });

  it("repaints the capture under every annotation", async () => {
    const { rerender } = mount();
    await flushImageLoad();
    const paintsBefore = context.calls.filter((call) =>
      call.startsWith("drawImage")
    ).length;

    rerender(
      <Annotator
        capture={capture()}
        editor={{
          annotations: [
            {
              color: "#ef4444",
              end: { x: 200, y: 150 },
              id: "a1",
              start: { x: 20, y: 30 },
              tool: "rectangle",
            },
          ],
          onChange: vi.fn(),
          onDone: vi.fn(),
        }}
        labels={DEFAULT_WIDGET_LABELS}
      />
    );

    expect(
      context.calls.filter((call) => call.startsWith("drawImage")).length
    ).toBeGreaterThan(paintsBefore);
  });

  const button = (name: string) =>
    screen.getByRole("button", { hidden: true, name });
  const drawn = (id: string): Annotation => ({
    color: "#ff5757",
    end: { x: 200, y: 150 },
    id,
    start: { x: 20, y: 30 },
    tool: "rectangle",
  });

  it("offers every tool by name and keeps one of them pressed", () => {
    mount();
    for (const name of [
      "Rectangle",
      "Arrow",
      "Draw",
      "Highlight",
      "Spotlight",
      "Text",
      "Hide",
    ]) {
      fireEvent.click(button(name));
      expect(button(name).getAttribute("aria-pressed")).toBe("true");
      expect(
        screen
          .getByRole("group", { hidden: true, name: "Drawing tools" })
          .querySelectorAll('[aria-pressed="true"]')
      ).toHaveLength(1);
    }
  });

  it("says what hiding is for while that tool is on", () => {
    mount();
    expect(screen.getByText(DEFAULT_WIDGET_LABELS.annotateHint)).toBeTruthy();
    fireEvent.click(button("Hide"));
    expect(screen.getByText(DEFAULT_WIDGET_LABELS.hideHint)).toBeTruthy();
  });

  it("takes back the last mark with the button and with the keyboard", () => {
    const onChange = vi.fn();
    mount({
      editor: {
        annotations: [drawn("first"), drawn("second")],
        onChange,
        onDone: vi.fn(),
      },
    });
    fireEvent.click(button("Undo"));
    fireEvent.keyDown(screen.getByRole("dialog", { hidden: true }), {
      key: "z",
      ctrlKey: true,
    });
    expect(onChange.mock.calls).toEqual([
      [[drawn("first")]],
      [[drawn("first")]],
    ]);

    fireEvent.click(button("Clear drawing"));
    expect(onChange).toHaveBeenLastCalledWith([]);
  });

  it("has nothing to undo on a clean screenshot", () => {
    mount();
    expect(button("Undo")).toHaveProperty("disabled", true);
    expect(button("Clear drawing")).toHaveProperty("disabled", true);
  });
});
