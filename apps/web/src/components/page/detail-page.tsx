"use client";

import { cn } from "@ctrl-ui/react/lib/cn";
import { Button } from "@ctrl-ui/react/ui/button";
import { SidebarSimple } from "@phosphor-icons/react";
import { useState } from "react";
import { AsidePane } from "@/components/page/pane/aside-pane";
import { ScrollPane } from "@/components/page/pane/scroll-pane";
import { useMinWidth } from "@/components/page/pane/use-min-width";

/** Content width plus the 32px gutters it keeps on each side. */
const COLUMN_CLASS = {
  list: "max-w-[64rem]",
  reading: "max-w-[49rem]",
} as const;

interface DetailPageProps {
  /** Facts and actions about the thing on the left. `mt-auto` pins a block down. */
  aside?: React.ReactNode;
  /** Without room for a second pane: a sheet behind a button, or a block below. */
  asideBelow?: "block" | "sheet";
  asideLabel?: string;
  /** A TopBar. */
  bar: React.ReactNode;
  children: React.ReactNode;
  /** Stays at the bottom of the main column, e.g. a composer. */
  footer?: React.ReactNode;
  viewportRef?: React.Ref<HTMLDivElement>;
  width?: keyof typeof COLUMN_CLASS;
}

export function DetailPage({
  aside,
  asideBelow = "sheet",
  asideLabel = "Details",
  bar,
  children,
  footer,
  viewportRef,
  width = "reading",
}: DetailPageProps) {
  const isWide = useMinWidth("lg");
  const [isAsideOpen, setIsAsideOpen] = useState(false);
  const columnClass = cn("mx-auto w-full px-5 md:px-8", COLUMN_CLASS[width]);
  const isBlock = Boolean(aside) && !isWide && asideBelow === "block";
  const hasSheetButton = Boolean(aside) && asideBelow === "sheet";

  return (
    <div className="bg-background flex min-h-0 min-w-0 flex-1">
      <ScrollPane
        bar={
          <>
            <div className="min-w-0 flex-1">{bar}</div>
            {hasSheetButton ? (
              <div className="shrink-0 pe-4 lg:hidden">
                <Button
                  aria-expanded={isAsideOpen}
                  aria-haspopup="dialog"
                  onClick={() => setIsAsideOpen(true)}
                  variant="surface"
                >
                  <SidebarSimple aria-hidden="true" />
                  {asideLabel}
                </Button>
              </div>
            ) : null}
          </>
        }
        footer={
          footer ? (
            <div className={cn(columnClass, "pb-4 md:pb-6")}>{footer}</div>
          ) : null
        }
        isPage
        viewportRef={viewportRef}
      >
        <div
          className={cn(
            columnClass,
            "flex flex-1 flex-col",
            footer ? "pb-10" : "pb-24"
          )}
        >
          {children}
          {isBlock ? (
            <aside
              aria-label={asideLabel}
              className="border-line mt-10 flex flex-col gap-8 border-t pt-8"
            >
              {aside}
            </aside>
          ) : null}
        </div>
      </ScrollPane>
      {aside && !isBlock ? (
        <AsidePane
          isWide={isWide}
          label={asideLabel}
          onOpenChange={setIsAsideOpen}
          open={isAsideOpen}
        >
          {aside}
        </AsidePane>
      ) : null}
    </div>
  );
}
