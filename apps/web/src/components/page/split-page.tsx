"use client";

import { cn } from "@ctrl-ui/react/lib/cn";
import { Button } from "@ctrl-ui/react/ui/button";
import { ScrollArea } from "@ctrl-ui/react/ui/scroll-area";
import { ArrowLeft } from "@phosphor-icons/react";
import { useEffect, useRef } from "react";
import { AsidePane } from "@/components/page/pane/aside-pane";
import { useMinWidth } from "@/components/page/pane/use-min-width";
import { VIEWPORT_STOP } from "@/components/page/pane/viewport-stop";
import { useFocusHeir } from "@/hooks/use-focus-heir";

interface SplitPageAside {
  content: React.ReactNode;
  label: string;
  onOpenChange: (open: boolean) => void;
  /** Whether the sheet that replaces the pane on smaller screens is open. */
  open: boolean;
}

interface SplitPageProps {
  aside?: SplitPageAside;
  /** The pane that shows what is picked in the list. */
  children: React.ReactNode;
  list: React.ReactNode;
  /** Stays above the list while it scrolls: the pane's title and its menus. */
  listHead?: React.ReactNode;
  /** Names the list pane and, on a phone, the way back to it. */
  listLabel: string;
  /** Called by the back button a phone shows above the detail pane. */
  onBack: () => void;
  /** Which of the two panes a phone shows. */
  showDetail: boolean;
}

/** How a list says which of its rows the detail pane shows. */
const OPEN_ROW = '[aria-current="true"]';

/**
 * On a phone the pane you came from is hidden, and focus with it. Move focus to
 * the pane that took its place so the keyboard and a screen reader follow. In
 * the list that is the row of what was open.
 */
function useFocusFollowsPane(showDetail: boolean) {
  const openRowRef = useRef<HTMLElement>(null);
  const listRef = useRef<HTMLElement>(null);
  const detailRef = useRef<HTMLElement>(null);
  const previousRef = useRef(showDetail);

  useEffect(() => {
    if (previousRef.current === showDetail) {
      return;
    }
    previousRef.current = showDetail;
    const shown = showDetail ? detailRef.current : listRef.current;
    const row = openRowRef.current?.isConnected ? openRowRef.current : null;
    const hidden = showDetail ? listRef.current : detailRef.current;
    const isHidden = hidden
      ? getComputedStyle(hidden).display === "none"
      : false;
    if (isHidden && !shown?.contains(document.activeElement)) {
      (row ?? shown)?.focus({ preventScroll: true });
      row?.scrollIntoView({ block: "nearest" });
    }
  }, [showDetail]);

  // The list forgets its open row as it comes back, so note it before that.
  useEffect(() => {
    openRowRef.current = showDetail
      ? (listRef.current?.querySelector<HTMLElement>(OPEN_ROW) ?? null)
      : null;
  });

  return { detailRef, listRef };
}

export function SplitPage({
  aside,
  children,
  list,
  listHead,
  listLabel,
  onBack,
  showDetail,
}: SplitPageProps) {
  const isWide = useMinWidth("xl");
  const { detailRef, listRef } = useFocusFollowsPane(showDetail);
  // "Close conversation" leaves with its conversation, a row with its list.
  const listPlace = useFocusHeir(() => listRef.current);
  const detailPlace = useFocusHeir(() => detailRef.current);

  return (
    <div className="bg-background flex min-h-0 min-w-0 flex-1">
      <section
        aria-label={listLabel}
        className={cn(
          "border-line flex min-h-0 w-full shrink-0 flex-col outline-none md:w-80 md:border-e lg:w-87.5",
          showDetail && "max-md:hidden"
        )}
        ref={listRef}
        tabIndex={-1}
        {...listPlace}
      >
        {listHead ? (
          <div className="shrink-0 px-5 pt-4 pb-3 md:pt-4.5">{listHead}</div>
        ) : null}
        <ScrollArea
          className="min-h-0 flex-1"
          contentClassName="flex min-h-full flex-col px-3 pb-4"
          lockAxis="x"
          viewportProps={VIEWPORT_STOP}
        >
          {list}
        </ScrollArea>
      </section>
      <section
        className={cn(
          "flex min-h-0 min-w-0 flex-1 flex-col outline-none",
          !showDetail && "max-md:hidden"
        )}
        ref={detailRef}
        tabIndex={-1}
        {...detailPlace}
      >
        <div className="flex shrink-0 px-2 pt-2 md:hidden">
          <Button onClick={onBack} variant="ghost">
            <ArrowLeft aria-hidden="true" />
            {listLabel}
          </Button>
        </div>
        {children}
      </section>
      {aside ? (
        <AsidePane
          isWide={isWide}
          label={aside.label}
          onOpenChange={aside.onOpenChange}
          open={aside.open}
          width="narrow"
        >
          {aside.content}
        </AsidePane>
      ) : null}
    </div>
  );
}
