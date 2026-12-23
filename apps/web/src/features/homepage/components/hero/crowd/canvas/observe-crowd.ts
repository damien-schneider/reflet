import { observeMotionVisibility } from "@/components/marketing/motion/observe-motion-visibility";
import { observeTheme } from "@/components/marketing/motion/observe-theme";
import { createCrowdLoop } from "@/features/homepage/components/hero/crowd/canvas/crowd-loop";
import { observeCrowdPointer } from "@/features/homepage/components/hero/crowd/canvas/crowd-pointer";
import { observeCrowdRoom } from "@/features/homepage/components/hero/crowd/canvas/crowd-room";
import { createCrowdSurface } from "@/features/homepage/components/hero/crowd/canvas/crowd-surface";
import type { CrowdScene } from "@/features/homepage/components/hero/crowd/crowd-choreography";
import { createDirector } from "@/features/homepage/components/hero/crowd/crowd-director";
import {
  arrangeCrowd,
  measureRoom,
  stageOf,
} from "@/features/homepage/components/hero/crowd/crowd-layout";

/** Puts the crowd in a canvas that covers `room`. */
export function observeCrowd(
  canvas: HTMLCanvasElement,
  room: HTMLElement,
  onPick: (person: number) => void
) {
  const context = canvas.getContext("2d");
  if (!context) {
    return null;
  }
  const director = createDirector();
  const surface = createCrowdSurface(canvas, context);
  const loop = createCrowdLoop({ director, surface });

  function arrange() {
    const measure = measureRoom(room);
    if (measure && measure.width > 0) {
      surface.resize(measure);
      director.seat(arrangeCrowd(measure), stageOf(measure));
      loop.redraw();
    }
  }

  function restage() {
    const measure = measureRoom(room);
    if (measure) {
      director.restage(stageOf(measure));
      loop.refresh();
    }
  }

  function recolor() {
    surface.readColours();
    loop.redraw();
  }

  arrange();
  const stops = [
    loop.stop,
    observeMotionVisibility(canvas, loop.setMode),
    observeTheme(recolor),
    observeCrowdRoom(room, { onCard: restage, onRoom: arrange }),
    observeCrowdPointer({
      canvas,
      onLook: loop.lookAt,
      onPick,
      personAt: director.personAt,
      room,
    }),
  ];
  canvas.addEventListener("contextrestored", recolor);

  return {
    dispose() {
      canvas.removeEventListener("contextrestored", recolor);
      for (const stop of stops) {
        stop();
      }
    },
    /** Ripples run until the visitor presses pause. */
    setRipples: loop.setRipples,
    /**
     * Does not read the page: that would lay it out during a click. When the
     * scene brings another card, `restage` follows in the same frame.
     */
    show(scene: CrowdScene) {
      director.direct(scene);
      loop.refresh();
    },
  };
}
