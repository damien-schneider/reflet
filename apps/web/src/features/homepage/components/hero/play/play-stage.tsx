"use client";

import { cn } from "@ctrl-ui/react/lib/cn";
import type { ReactNode } from "react";
import { useReducer, useRef } from "react";
import { useIsMoving } from "@/components/marketing/motion/use-is-moving";
import { CrowdCanvas } from "@/features/homepage/components/hero/crowd/canvas/crowd-canvas";
import { StillCrowd } from "@/features/homepage/components/hero/crowd/paint/still-crowd-image";
import { AskerMark } from "@/features/homepage/components/hero/play/asker-mark";
import { MomentCard } from "@/features/homepage/components/hero/play/moment-card";
import { PlayDock } from "@/features/homepage/components/hero/play/play-dock";
import { PLAY_MOMENTS } from "@/features/homepage/components/hero/play/play-moments";
import type {
  PlayAction,
  PlayState,
} from "@/features/homepage/components/hero/play/play-state";
import {
  FIRST_STATE,
  isAdvancing,
  play,
  sceneOf,
  votesOf,
} from "@/features/homepage/components/hero/play/play-state";

/** Where the asker, the card and the dock stand: closer in a short window. */
const STAGE_PLACES =
  "[--asker-bottom:clamp(8.5rem,calc(8.5rem+(100svh-42rem)*0.21),10.75rem)] [--asker-left:50%] [--card-rise:2.375rem] [--card-room:11.5rem] [--card-shift:1.375rem] [--dock-bottom:clamp(1rem,calc(1rem+(100svh-44rem)*0.16),2.25rem)] sm:[--asker-bottom:clamp(8.5rem,calc(11rem+(100svh-52rem)*0.31),14.25rem)] sm:[--card-room:10.5rem] lg:[--asker-left:calc(50%-1.25rem)]";
/** In a very short window the card stands beside the asker, not above. */
const SHORT_STAGE_PLACES =
  "sm:[@media(max-height:47rem)]:[--card-rise:-2rem] sm:[@media(max-height:47rem)]:[--card-shift:2.75rem]";
const STAGE_SIZE =
  "min-h-[calc(clamp(36rem,100svh,64rem)-4rem)] lg:min-h-[calc(clamp(36rem,100svh,64rem)-4.75rem)]";
const CARD_PLACE =
  "absolute inset-x-5 bottom-[calc(var(--asker-bottom)+var(--card-rise))] sm:right-auto sm:left-[calc(var(--asker-left)+var(--card-shift))]";
/** The crowd goes on below the hero, so it fades instead of being cut. */
const CROWD_PLACE =
  "absolute inset-0 [mask-image:linear-gradient(to_top,transparent,black_7rem)]";

function announcementOf(state: PlayState) {
  const moment = PLAY_MOMENTS.find((entry) => entry.moment === state.moment);
  if (state.pace === "auto" || state.draft !== null || !moment) {
    return "";
  }
  return state.moment === "vote"
    ? `${moment.caption} ${votesOf(state)} votes.`
    : moment.caption;
}

interface PlayStageProps {
  /** The headline and its buttons, rendered on the server. */
  children: ReactNode;
  labelledBy: string;
}

/** The hero: a headline, and a crowd that acts out what Reflet does. */
export function PlayStage({ children, labelledBy }: PlayStageProps) {
  const room = useRef<HTMLElement>(null);
  const dock = useRef<HTMLDivElement>(null);
  const [state, dispatch] = useReducer(play, FIRST_STATE);
  const isLive = useIsMoving(room);
  const { moment } = state;
  const isPaused = state.pace === "paused";
  const scene = sceneOf(state);

  const act = (action: PlayAction) => {
    dispatch(action);
    if (action.type === "ask") {
      // The form is gone: focus follows the story that starts now.
      dock.current
        ?.querySelector<HTMLElement>("[aria-pressed=true]")
        ?.focus({ preventScroll: true });
    }
  };

  return (
    <section
      aria-labelledby={labelledBy}
      className={cn(
        "group/stage relative isolate flex flex-col overflow-x-clip",
        STAGE_SIZE,
        STAGE_PLACES,
        SHORT_STAGE_PLACES
      )}
      ref={room}
    >
      <div className={CROWD_PLACE}>
        <CrowdCanvas
          isPaused={isPaused}
          onPick={(person) => act({ person, type: "pick" })}
          room={room}
          scene={scene}
        />
        <noscript>
          <StillCrowd />
        </noscript>
      </div>
      <div className="pointer-events-none relative flex justify-center px-5">
        <div className="*:pointer-events-auto" data-crowd="copy">
          {children}
        </div>
      </div>
      <div className="min-h-[calc(var(--asker-bottom)+var(--card-rise)+var(--card-room)-var(--dock-bottom)-2.75rem)] flex-1" />
      <AskerMark moment={moment} />
      <div
        className={`${CARD_PLACE} invisible h-39 sm:w-87`}
        data-crowd="reserve"
      />
      <div className={`${CARD_PLACE} pointer-events-none`} data-crowd="card">
        <MomentCard act={act} state={state} />
      </div>
      <div
        className="invisible absolute inset-x-5 bottom-(--dock-bottom) mx-auto h-11 max-w-108"
        data-crowd="dock"
      />
      <div
        className="relative z-10 mb-(--dock-bottom) flex justify-center noscript:invisible [@media(min-height:40.5rem)]:sticky [@media(min-height:40.5rem)]:bottom-4"
        ref={dock}
      >
        <PlayDock
          isAdvancing={isAdvancing(state)}
          isLive={isLive}
          isPaused={isPaused}
          moment={moment}
          onAdvance={() => act({ type: "advance" })}
          onSelect={(next) => act({ moment: next, type: "select" })}
          onTogglePause={() => act({ type: "togglePause" })}
        />
      </div>
      <p className="sr-only" role="status">
        {announcementOf(state)}
      </p>
    </section>
  );
}
