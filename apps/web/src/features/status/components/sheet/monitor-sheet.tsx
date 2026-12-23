"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import {
  Sheet,
  SheetBody,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@ctrl-ui/react/ui/sheet";
import { Text, TextLink } from "@ctrl-ui/react/ui/typography";
import { ArrowUpRight, Pause, Play, Trash } from "@phosphor-icons/react";
import dynamic from "next/dynamic";
import { useState } from "react";
import { SectionHead } from "@/components/page/section/section-head";
import { agoWords } from "@/components/status/uptime/uptime-format";
import { DeleteMonitorDialog } from "@/features/status/components/monitors/monitor-menu";
import type { MonitorSettingsProps } from "@/features/status/components/sheet/monitor-settings";
import { MonitorSettings } from "@/features/status/components/sheet/monitor-settings";
import { RecentChecks } from "@/features/status/components/sheet/recent-checks";
import { isMonitorShown } from "@/features/status/hooks/use-health-params";
import type { MonitorActions } from "@/features/status/hooks/use-monitor-actions";
import type { Monitor } from "@/features/status/lib/health/health-types";
import {
  intervalWords,
  monitorStateWords,
} from "@/features/status/lib/health/health-words";
import { shortAddress } from "@/features/status/lib/health/monitor-draft";
import { useNow } from "@/hooks/use-minute";

/** The sheet opens on a click, so the charts wait for it. */
const LatencyChart = dynamic(() =>
  import("@/features/status/components/sheet/latency-chart").then(
    (module) => module.LatencyChart
  )
);

interface MonitorSheetProps extends Omit<MonitorSettingsProps, "monitor"> {
  /** Admins only; everyone else reads. */
  actions?: MonitorActions;
  /** `null` while closed. */
  monitorId: string | null;
  monitors: readonly Monitor[];
  onClose: () => void;
}

interface SheetContentProps
  extends Omit<MonitorSheetProps, "monitorId" | "monitors"> {
  /** Somebody deleted it while it was open here. */
  isGone: boolean;
  monitor: Monitor;
}

/** "Operational. Checked 2 minutes ago, then every 5 minutes." */
function useMonitorState(monitor: Monitor): string {
  const now = useNow();
  const { lastCheckedAt } = monitor;
  const ago = lastCheckedAt
    ? `Checked ${agoWords(now - lastCheckedAt)}`
    : "Not checked yet";
  const next =
    monitor.status === "paused"
      ? "nothing is checked while it is paused"
      : `then ${intervalWords([monitor.checkIntervalMinutes])}`;
  return `${monitorStateWords(monitor)}. ${ago}, ${next}.`;
}

function SheetActions({
  actions,
  monitor,
  onClose,
}: {
  actions: MonitorActions;
  monitor: Monitor;
  onClose: () => void;
}) {
  const [isConfirming, setIsConfirming] = useState(false);
  const isPaused = monitor.status === "paused";
  const remove = async () => {
    const isDeleted = await actions.remove(monitor);
    // Another page or another monitor may be open by now.
    if (isDeleted && isMonitorShown(monitor._id)) {
      onClose();
    }
  };
  return (
    <SheetFooter className="justify-between">
      <Button
        onClick={() => actions.setPaused(monitor, !isPaused)}
        variant="surface"
      >
        {isPaused ? <Play aria-hidden="true" /> : <Pause aria-hidden="true" />}
        {isPaused ? "Resume checks" : "Pause checks"}
      </Button>
      <Button
        onClick={() => setIsConfirming(true)}
        tone="danger"
        variant="ghost"
      >
        <Trash aria-hidden="true" />
        Delete monitor
      </Button>
      <DeleteMonitorDialog
        monitor={monitor}
        onConfirm={remove}
        onOpenChange={setIsConfirming}
        open={isConfirming}
      />
    </SheetFooter>
  );
}

function MonitorSheetContent({
  actions,
  isGone,
  monitor,
  onClose,
  ...settings
}: SheetContentProps) {
  const state = useMonitorState(monitor);
  return (
    <>
      <SheetHeader>
        <SheetTitle className="[overflow-wrap:anywhere]">
          {monitor.name}
        </SheetTitle>
        <SheetDescription>
          {isGone
            ? "This monitor no longer exists. Someone may have deleted it."
            : state}
        </SheetDescription>
        <Text as="p" className="min-w-0 truncate" size="label" tone="muted">
          <TextLink href={monitor.url} rel="noreferrer" target="_blank">
            {shortAddress(monitor.url)}
            <ArrowUpRight aria-hidden="true" className="ms-1 inline size-3.5" />
          </TextLink>
        </Text>
      </SheetHeader>
      <SheetBody className="flex flex-col gap-9">
        <section className="flex flex-col gap-3">
          <SectionHead as="h3" title="Response time" />
          <LatencyChart latencyByHour={monitor.latencyByHour} />
        </section>
        <section className="flex flex-col gap-1">
          <SectionHead as="h3" count="last two days" title="Checks" />
          <RecentChecks monitorId={monitor._id} />
        </section>
        {actions ? (
          <section className="flex flex-col gap-4">
            <SectionHead as="h3" title="Settings" />
            <MonitorSettings {...settings} monitor={monitor} />
          </section>
        ) : null}
      </SheetBody>
      {actions && !isGone ? (
        <SheetActions actions={actions} monitor={monitor} onClose={onClose} />
      ) : null}
    </>
  );
}

/** One monitor in full: how it answers, why it failed, and how it is checked. */
export function MonitorSheet({
  monitorId,
  monitors,
  onClose,
  ...rest
}: MonitorSheetProps) {
  const monitor = monitors.find(({ _id }) => _id === monitorId);
  // The sheet keeps its content while it slides away, and when a teammate
  // deletes the monitor: what is typed in the settings stays readable.
  const [shown, setShown] = useState(monitor);
  if (monitor && monitor !== shown) {
    setShown(monitor);
  }
  const isGone = !monitor && shown?._id === monitorId;
  return (
    <Sheet
      onOpenChange={(open) => {
        if (!open) {
          onClose();
        }
      }}
      open={monitor !== undefined || isGone}
    >
      <SheetContent className="w-full max-w-lg" showCloseButton>
        {shown ? (
          <MonitorSheetContent
            {...rest}
            isGone={isGone}
            key={shown._id}
            monitor={shown}
            onClose={onClose}
          />
        ) : null}
      </SheetContent>
    </Sheet>
  );
}
