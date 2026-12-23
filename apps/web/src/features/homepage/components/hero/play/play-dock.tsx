"use client";

import { cn } from "@ctrl-ui/react/lib/cn";
import {
  Toolbar,
  ToolbarButton,
  ToolbarSeparator,
} from "@ctrl-ui/react/ui/toolbar";
import { Text } from "@ctrl-ui/react/ui/typography";
import type { Icon } from "@phosphor-icons/react";
import {
  ArrowFatUp,
  ChatCircle,
  Package,
  Pause,
  Play,
  Star,
} from "@phosphor-icons/react";
import type { Moment } from "@/features/homepage/components/hero/crowd/crowd-choreography";
import { PLAY_MOMENTS } from "@/features/homepage/components/hero/play/play-moments";

const ICONS: Record<Moment, Icon> = {
  ask: ChatCircle,
  ship: Package,
  survey: Star,
  vote: ArrowFatUp,
};

const DOCK_LOOK =
  "[--cui-toolbar-background:var(--popover)] [--cui-toolbar-border-width:1px] [--cui-toolbar-item-active-background:var(--primary)] [--cui-toolbar-item-active-foreground:var(--primary-foreground)] [--cui-toolbar-item-icon-size:0.9375rem] [--cui-toolbar-item-radius:999px] [--cui-toolbar-padding:0.3125rem] [--cui-toolbar-radius:999px] [--cui-toolbar-shadow:var(--shadow-floating)]";
const DOCK_SIZE =
  "[--control-h-sm:2.125rem] [--padding-x:1.125rem] pointer-coarse:[--control-h-sm:2.75rem] max-[26rem]:[--padding-x:1rem]";

interface PlayDockProps {
  isAdvancing: boolean;
  isLive: boolean;
  isPaused: boolean;
  moment: Moment;
  onAdvance: () => void;
  onSelect: (moment: Moment) => void;
  onTogglePause: () => void;
}

/**
 * The line that says when the next moment comes also brings it: when it is
 * full, the play moves on. It waits while somebody reads or uses the card.
 */
function Progress({ isLive, onDone }: { isLive: boolean; onDone: () => void }) {
  return (
    <span
      aria-hidden="true"
      className="absolute inset-x-3 bottom-1 h-0.5 overflow-hidden rounded-full motion-reduce:hidden"
    >
      <span
        className="animate-in slide-in-from-left-full block size-full rounded-full bg-current opacity-60 duration-[6500ms] ease-linear group-has-[[data-crowd=card]:focus-within]/stage:[animation-play-state:paused] group-has-[[data-crowd=card]:hover]/stage:[animation-play-state:paused] data-[live=false]:[animation-play-state:paused]"
        data-live={isLive}
        onAnimationEnd={onDone}
      />
    </span>
  );
}

export function PlayDock({
  isAdvancing,
  isLive,
  isPaused,
  moment: current,
  onAdvance,
  onSelect,
  onTogglePause,
}: PlayDockProps) {
  return (
    <Toolbar
      aria-label="Try it"
      className={cn("gap-0.5", DOCK_LOOK, DOCK_SIZE)}
    >
      <Text
        aria-hidden="true"
        className="mr-1 ml-3 max-sm:hidden"
        size="caption"
        tone="muted"
        weight="medium"
      >
        Try it
      </Text>
      {PLAY_MOMENTS.map(({ label, moment }) => {
        const MomentIcon = ICONS[moment];
        const isCurrent = moment === current;
        return (
          <ToolbarButton
            aria-pressed={isCurrent}
            className="relative overflow-hidden"
            key={moment}
            onClick={() => onSelect(moment)}
          >
            <MomentIcon aria-hidden className="max-[26rem]:hidden!" />
            {label}
            {isCurrent && isAdvancing ? (
              <Progress isLive={isLive} onDone={onAdvance} />
            ) : null}
          </ToolbarButton>
        );
      })}
      <ToolbarSeparator className="mx-1.5 my-2 motion-reduce:hidden max-sm:mx-0.5" />
      <ToolbarButton
        aria-label={isPaused ? "Play the animation" : "Pause the animation"}
        className="motion-reduce:hidden"
        iconOnly
        onClick={onTogglePause}
      >
        {isPaused ? (
          <Play aria-hidden weight="fill" />
        ) : (
          <Pause aria-hidden weight="fill" />
        )}
      </ToolbarButton>
    </Toolbar>
  );
}
