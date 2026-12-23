"use client";

import { cn } from "@ctrl-ui/react/lib/cn";
import { ScrollArea } from "@ctrl-ui/react/ui/scroll-area";
import { useImperativeHandle, useRef } from "react";
import { useScrollMemory } from "@/components/page/pane/use-scroll-memory";
import { VIEWPORT_STOP } from "@/components/page/pane/viewport-stop";
import { ScrollFade } from "@/components/page/scroll-fade";

interface ScrollPaneProps {
  /** Floats over the content, 56px tall. The content starts 80px down. */
  bar?: React.ReactNode;
  children: React.ReactNode;
  /** Layout only. */
  className?: string;
  contentClassName?: string;
  /** Stays at the bottom while the content scrolls, e.g. a composer. */
  footer?: React.ReactNode;
  /** Sits on a card or a sheet: content fades by itself, in any color. */
  isOnCard?: boolean;
  /** The column is the page: going back returns to where it was left. */
  isPage?: boolean;
  viewportRef?: React.Ref<HTMLDivElement>;
}

/**
 * One column that scrolls on its own, with an optional pinned bar and foot. The
 * bar comes first in the markup, so Tab meets the way back before the content.
 */
export function ScrollPane({
  bar,
  children,
  className,
  contentClassName,
  footer,
  isOnCard = false,
  isPage = false,
  viewportRef,
}: ScrollPaneProps) {
  const ownRef = useRef<HTMLDivElement>(null);
  useImperativeHandle<HTMLDivElement | null, HTMLDivElement | null>(
    viewportRef,
    () => ownRef.current,
    []
  );
  useScrollMemory(ownRef, isPage);

  return (
    <div
      className={cn("relative flex min-h-0 min-w-0 flex-1 flex-col", className)}
    >
      {bar ? (
        <div className="absolute inset-x-0 top-0 z-(--z-sticky)">
          <ScrollFade edge="top" />
          <div className="relative flex min-w-0 items-center">{bar}</div>
        </div>
      ) : null}
      <ScrollArea
        className="min-h-0 flex-1"
        contentClassName={cn(
          "flex min-h-full flex-col",
          bar && "pt-20",
          contentClassName
        )}
        lockAxis="x"
        mask={isOnCard}
        viewportClassName={cn(bar && "scroll-pt-20", footer && "scroll-pb-10")}
        viewportProps={VIEWPORT_STOP}
        viewportRef={ownRef}
      >
        {children}
      </ScrollArea>
      {footer ? (
        <div className="relative shrink-0">
          {isOnCard ? null : (
            <ScrollFade className="bottom-full" edge="bottom" />
          )}
          {footer}
        </div>
      ) : null}
    </div>
  );
}
