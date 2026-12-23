"use client";

import { cn } from "@ctrl-ui/react/lib/cn";
import { Button } from "@ctrl-ui/react/ui/button";
import { Text } from "@ctrl-ui/react/ui/typography";
import { CaretDownIcon, CaretRightIcon } from "@phosphor-icons/react";
import type { ReactNode } from "react";
import { StageMenu } from "@/components/request/stage/stage-menu";
import { useSingleKey } from "@/hooks/use-single-key";
import type { StageTrackSegment, WorkspaceStage } from "@/lib/stage";
import { buildStageTrack } from "@/lib/stage";

function TrackBar<Stage extends WorkspaceStage>({
  segments,
}: {
  segments: StageTrackSegment<Stage>[];
}) {
  return (
    <span aria-hidden="true" className="flex gap-[3px]">
      {segments.map(({ isLit, isPhaseStart, stage }) => (
        <span
          className={cn(
            "bg-line h-1.5 min-w-0 flex-1 overflow-hidden rounded-[3px]",
            isPhaseStart && "ml-1.5"
          )}
          data-lit={isLit}
          key={stage._id}
        >
          <span
            className={cn(
              "bg-primary ease-emphasized block size-full origin-left rounded-[3px] transition-transform duration-(--duration-base) motion-reduce:transition-none",
              isLit ? "scale-x-100" : "scale-x-0"
            )}
          />
        </span>
      ))}
    </span>
  );
}

function StageName({ isMuted, name }: { isMuted: boolean; name: string }) {
  return (
    <Text
      as="span"
      className="min-w-0 text-left break-words"
      size="body-lg"
      tone={isMuted ? "muted" : "foreground"}
      weight="semibold"
    >
      {name}
    </Text>
  );
}

interface StageNameMenuProps<Stage extends WorkspaceStage> {
  audienceFor?: (stage: Stage) => string;
  currentId: string | null | undefined;
  hasShortcut: boolean;
  isClosed: boolean;
  isPending: boolean;
  menuFooter?: ReactNode;
  name: string;
  onMove: (stage: Stage) => void;
  stages: readonly Stage[];
}

function StageNameMenu<Stage extends WorkspaceStage>({
  audienceFor,
  currentId,
  hasShortcut,
  isClosed,
  isPending,
  menuFooter,
  name,
  onMove,
  stages,
}: StageNameMenuProps<Stage>) {
  const key = useSingleKey("s");
  return (
    <StageMenu
      audienceFor={audienceFor}
      currentId={currentId}
      footer={menuFooter}
      hasShortcut={hasShortcut}
      onSelect={onMove}
      stages={stages}
    >
      <Button
        aria-keyshortcuts={hasShortcut ? key : undefined}
        aria-label={`Stage: ${name}`}
        className="-ml-2 h-auto min-h-8 shrink whitespace-normal [--cui-button-padding-inline:0.5rem]"
        disabled={isPending}
        focusableWhenDisabled
        variant="ghost"
      >
        <StageName isMuted={isClosed} name={name} />
        <CaretDownIcon aria-hidden="true" className="text-muted-foreground" />
      </Button>
    </StageMenu>
  );
}

interface NextStageButtonProps {
  isPending: boolean;
  label: string;
  onClick: () => void;
}

function NextStageButton({ isPending, label, onClick }: NextStageButtonProps) {
  return (
    <Button
      className="min-w-0 shrink"
      disabled={isPending}
      focusableWhenDisabled
      onClick={onClick}
      size="sm"
      variant="link"
    >
      <span className="truncate">{label}</span>
      <CaretRightIcon aria-hidden="true" />
    </Button>
  );
}

interface StageTrackProps<Stage extends WorkspaceStage> {
  audienceFor?: (stage: Stage) => string;
  className?: string;
  currentId: string | null | undefined;
  /** When it lands: "In January 4.2", "No milestone yet". */
  footnote?: ReactNode;
  hasShortcut?: boolean;
  isPending?: boolean;
  menuFooter?: ReactNode;
  /** Leave it out for people who may not move the request. */
  onMove?: (stage: Stage) => void;
  /** Takes the place of "Move to …" once there is no next stage. */
  shippedAction?: ReactNode;
  stages: readonly Stage[];
}

export function StageTrack<Stage extends WorkspaceStage>({
  audienceFor,
  className,
  currentId,
  footnote,
  hasShortcut = true,
  isPending = false,
  menuFooter,
  onMove,
  shippedAction,
  stages,
}: StageTrackProps<Stage>) {
  const { current, isClosed, next, position, segments } = buildStageTrack(
    stages,
    currentId
  );
  const name = current?.name ?? "No stage";
  return (
    <div
      aria-busy={isPending}
      className={cn("flex w-full flex-col gap-2.5", className)}
    >
      <div className="flex min-h-8 items-center justify-between gap-3">
        {onMove ? (
          <StageNameMenu
            audienceFor={audienceFor}
            currentId={currentId}
            hasShortcut={hasShortcut}
            isClosed={isClosed}
            isPending={isPending}
            menuFooter={menuFooter}
            name={name}
            onMove={onMove}
            stages={stages}
          />
        ) : (
          <StageName isMuted={isClosed} name={name} />
        )}
        {position === null ? null : (
          <Text
            as="span"
            className="shrink-0"
            numeric
            size="label"
            tone="muted"
            weight="medium"
          >
            {position} of {segments.length}
          </Text>
        )}
      </div>
      <TrackBar segments={segments} />
      <div className="flex min-h-5 items-center justify-between gap-4">
        <Text as="span" className="min-w-0" size="label" tone="muted">
          {footnote}
        </Text>
        {onMove && next ? (
          <NextStageButton
            isPending={isPending}
            label={isClosed ? "Reopen" : `Move to ${next.name}`}
            onClick={() => onMove(next)}
          />
        ) : (
          shippedAction
        )}
      </div>
    </div>
  );
}
