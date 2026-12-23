import { afterEach, describe, expect, it, vi } from "vitest";
import { observeCrowdPointer } from "@/features/homepage/components/hero/crowd/canvas/crowd-pointer";

const OFFSET = { left: 100, top: 50 };
const SEAT = { x: 20, y: 30 };
const PERSON = 7;

function enterRoom() {
  const room = document.createElement("section");
  const canvas = document.createElement("canvas");
  const headline = document.createElement("h1");
  room.append(canvas, headline);
  document.body.append(room);
  vi.spyOn(canvas, "getBoundingClientRect").mockReturnValue(
    new DOMRect(OFFSET.left, OFFSET.top, 400, 300)
  );
  const onLook = vi.fn();
  const onPick = vi.fn();
  const stop = observeCrowdPointer({
    canvas,
    onLook,
    onPick,
    personAt: ({ x, y }) => (x === SEAT.x && y === SEAT.y ? PERSON : null),
    room,
  });
  const send = (target: Element, type: string, pointerType = "mouse") =>
    target.dispatchEvent(
      new PointerEvent(type, {
        bubbles: true,
        clientX: OFFSET.left + SEAT.x,
        clientY: OFFSET.top + SEAT.y,
        pointerType,
      })
    );
  return { canvas, headline, onLook, onPick, room, send, stop };
}

const showsHand = (canvas: Element) => canvas.hasAttribute("data-over-person");

describe("observeCrowdPointer", () => {
  afterEach(() => {
    document.body.replaceChildren();
  });

  it("follows the mouse in the coordinates of the canvas, until it leaves", () => {
    const { canvas, onLook, room, send } = enterRoom();
    send(canvas, "pointermove");
    expect(onLook).toHaveBeenLastCalledWith(SEAT);
    expect(showsHand(canvas)).toBe(true);
    send(room, "pointerleave");
    expect(onLook).toHaveBeenLastCalledWith(null);
    expect(showsHand(canvas)).toBe(false);
  });

  it("offers nobody to pick where something lies over the crowd", () => {
    const { canvas, headline, onLook, send } = enterRoom();
    send(headline, "pointermove");
    expect(onLook).toHaveBeenLastCalledWith(SEAT);
    expect(showsHand(canvas)).toBe(false);
  });

  it("does not take a finger that scrolls for a look", () => {
    const { canvas, onLook, send } = enterRoom();
    send(canvas, "pointermove", "touch");
    expect(onLook).not.toHaveBeenCalled();
  });

  it("picks whoever is clicked, until it is stopped", () => {
    const { canvas, onPick, send, stop } = enterRoom();
    send(canvas, "click", "touch");
    expect(onPick).toHaveBeenCalledExactlyOnceWith(PERSON);
    stop();
    send(canvas, "click");
    expect(onPick).toHaveBeenCalledTimes(1);
  });
});
