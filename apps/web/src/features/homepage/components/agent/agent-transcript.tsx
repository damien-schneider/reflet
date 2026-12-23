"use client";

import { cn } from "@ctrl-ui/react/lib/cn";
import { Button } from "@ctrl-ui/react/ui/button";
import { Heading, Text } from "@ctrl-ui/react/ui/typography";
import { ArrowClockwise, Check } from "@phosphor-icons/react";
import { STATUS_DEFINITIONS } from "@reflet/backend/convex/organizations/status_definitions";
import { useRef } from "react";
import { useSequence } from "@/components/marketing/motion/use-sequence";
import {
  AGENT_COMMAND,
  AGENT_STEPS,
} from "@/features/homepage/components/agent/agent-run";

const LINE_INTERVAL_MS = 460;
const REVEAL_CLASS =
  "transition-[opacity,translate] duration-(--duration-slow) ease-emphasized motion-reduce:transition-none data-[shown=false]:translate-y-1.5 data-[shown=false]:opacity-0";

/** One agent run. It writes itself once, or stands finished without motion. */
export function AgentTranscript() {
  const transcript = useRef<HTMLDivElement>(null);
  const { finish, isRunning, play, step } = useSequence(transcript, {
    intervalMs: LINE_INTERVAL_MS,
    steps: AGENT_STEPS.length + 1,
  });
  const isMerged = step > AGENT_STEPS.length;

  return (
    <div className="flex flex-col gap-7" ref={transcript}>
      <div className="flex items-center gap-3">
        <Text className="flex-1" mono size="heading-3">
          <span aria-hidden="true" className="text-ochre-soft">
            &gt;{" "}
          </span>
          {AGENT_COMMAND}
        </Text>
        <span className="motion-reduce:hidden">
          <Button onClick={isRunning ? finish : play} size="sm" variant="quiet">
            {isRunning ? null : <ArrowClockwise aria-hidden />}
            {isRunning ? "Skip to the end" : "Run again"}
          </Button>
        </span>
      </div>
      <ol className="flex flex-col gap-3">
        {AGENT_STEPS.map(({ text, time }, index) => (
          <li
            className={cn("flex items-start gap-3", REVEAL_CLASS)}
            data-shown={index < step}
            key={text}
          >
            <Check
              aria-hidden
              className="text-brand-text mt-1 shrink-0"
              size={16}
            />
            <Text className="min-w-0 flex-1" mono size="body">
              {text}
            </Text>
            <Text className="mt-0.5" mono size="caption" tone="muted">
              {time}
            </Text>
          </li>
        ))}
      </ol>
      <div
        className={cn(
          "border-line flex flex-col gap-3 border-t pt-7",
          REVEAL_CLASS
        )}
        data-shown={isMerged}
      >
        <div className="[&>*]:text-brand-text">
          <Heading
            className="[--text-heading-1:clamp(2.25rem,1.6rem+2.6vw,3.5rem)]"
            level={3}
            size="heading-1"
          >
            Merged at 10:31.
          </Heading>
        </div>
        <Text as="p" tone="muted">
          GitHub tells Reflet, and the request moves to{" "}
          {STATUS_DEFINITIONS.completed.name}. 50 minutes after the report.
        </Text>
      </div>
    </div>
  );
}
