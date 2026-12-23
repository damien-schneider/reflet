"use client";

import { cn } from "@ctrl-ui/react/lib/cn";
import { Button } from "@ctrl-ui/react/ui/button";
import { Text } from "@ctrl-ui/react/ui/typography";
import { ArrowClockwise } from "@phosphor-icons/react";
import { useRef } from "react";
import { useSequence } from "@/components/marketing/motion/use-sequence";
import { DemoWindow } from "@/features/marketing/product/demo-window";
import type { TerminalLine } from "@/features/marketing/product/demos/fix/agent-run-steps";
import {
  queueAfter,
  TERMINAL_LINES,
} from "@/features/marketing/product/demos/fix/agent-run-steps";
import { QueueCard } from "@/features/marketing/product/demos/fix/queue-card";

const LINE_INTERVAL_MS = 700;

const LINE_LOOK = {
  command: { mark: ">", tone: "foreground" },
  done: { mark: "✓", tone: "success" },
  output: { mark: "", tone: "muted" },
} as const satisfies Record<TerminalLine["kind"], object>;

function Line({ isShown, line }: { isShown: boolean; line: TerminalLine }) {
  const { mark, tone } = LINE_LOOK[line.kind];
  return (
    <li
      className={cn(
        "ease-emphasized flex gap-3 transition-[opacity,translate] duration-(--duration-base) motion-reduce:transition-none",
        line.kind === "command" && "pt-2 first:pt-0",
        isShown ? "opacity-100" : "translate-y-1 opacity-0"
      )}
    >
      <Text
        aria-hidden="true"
        className="w-3 shrink-0"
        mono
        size="label"
        tone={line.kind === "done" ? "success" : "muted"}
      >
        {mark}
      </Text>
      <Text className="min-w-0 wrap-anywhere" mono size="label" tone={tone}>
        {line.text}
      </Text>
    </li>
  );
}

/** The agent works in the terminal. The queue shows it to the team. */
export function FixDemo() {
  const terminal = useRef<HTMLDivElement>(null);
  const { finish, isRunning, play, step } = useSequence(terminal, {
    intervalMs: LINE_INTERVAL_MS,
    steps: TERMINAL_LINES.length,
  });
  return (
    <DemoWindow
      className="flex flex-col justify-between gap-8"
      label="Example: a coding agent claims a request in the terminal"
      surface="ink"
    >
      <div className="flex flex-col gap-5" ref={terminal}>
        <div className="flex min-h-8 items-center justify-between gap-3">
          <Text size="label" tone="muted">
            Terminal
          </Text>
          <span className="motion-reduce:hidden">
            <Button
              onClick={isRunning ? finish : play}
              size="sm"
              variant="quiet"
            >
              {isRunning ? null : <ArrowClockwise aria-hidden />}
              {isRunning ? "Skip to the end" : "Run again"}
            </Button>
          </span>
        </div>
        <ol className="flex flex-col gap-2">
          {TERMINAL_LINES.map((line, index) => (
            <Line isShown={index < step} key={line.text} line={line} />
          ))}
        </ol>
      </div>
      <QueueCard state={queueAfter(step)} />
    </DemoWindow>
  );
}
