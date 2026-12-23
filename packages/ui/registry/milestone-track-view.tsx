"use client";

import { useState } from "react";

import { cn } from "@/lib/utils";

export interface Milestone {
  colorHex: string;
  emoji: string;
  horizonLabel: string;
  horizonShort: string;
  id: string;
  name: string;
  progress: {
    total: number;
    completed: number;
    inProgress: number;
    percentage: number;
  };
  targetDate: string | null;
}

export interface MilestoneTrackViewProps {
  className?: string;
  milestones: Milestone[];
}

const HORIZONS = [
  { label: "Now", short: "Now" },
  { label: "Next Quarter", short: "3mo" },
  { label: "6 Months", short: "6mo" },
];

interface MilestoneButtonProps {
  isActive: boolean;
  milestone: Milestone;
  onToggle: () => void;
}

function MilestoneButton({
  isActive,
  milestone,
  onToggle,
}: MilestoneButtonProps) {
  return (
    <button
      aria-expanded={isActive}
      className={cn(
        "focus-visible:outline-ring flex items-center gap-1.5 rounded-sm px-2 py-1.5 text-left text-xs focus-visible:outline-2 focus-visible:outline-offset-2",
        isActive ? "ring-ring ring-1" : "hover:ring-border hover:ring-1"
      )}
      onClick={onToggle}
      style={{ backgroundColor: `${milestone.colorHex}18` }}
      type="button"
    >
      <span aria-hidden>{milestone.emoji}</span>
      <span className="truncate font-medium" title={milestone.name}>
        {milestone.name}
      </span>
    </button>
  );
}

interface MilestonePanelProps {
  isOpen: boolean;
  /** Stays set while the panel closes, so its text does not vanish first. */
  milestone: Milestone | undefined;
}

function MilestonePanel({ isOpen, milestone }: MilestonePanelProps) {
  return (
    <div
      aria-hidden={!isOpen}
      className={cn(
        "grid transition-[grid-template-rows,opacity] duration-300 ease-out motion-reduce:transition-none",
        isOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
      )}
      inert={!isOpen}
    >
      <div className="min-h-0 overflow-hidden">
        {milestone && (
          <div className="bg-card text-muted-foreground mt-2 rounded-lg border p-3 text-xs">
            {milestone.name} — {milestone.progress.completed} /{" "}
            {milestone.progress.total} complete
          </div>
        )}
      </div>
    </div>
  );
}

export function MilestoneTrackView({
  milestones,
  className,
}: MilestoneTrackViewProps) {
  const [activeId, setActiveId] = useState<string | null>(null);
  const [shownId, setShownId] = useState<string | null>(null);

  const toggleMilestone = (id: string) => {
    if (activeId === id) {
      setActiveId(null);
      return;
    }
    setActiveId(id);
    setShownId(id);
  };

  return (
    <div className={cn("w-full", className)}>
      <div className="bg-secondary rounded-xl p-3">
        <div className="flex items-stretch gap-0.5">
          {HORIZONS.map(({ label, short }, i) => (
            <div
              className="flex min-w-0 flex-1 flex-col gap-0.5"
              key={label}
              style={{ flexGrow: 1 + i * 0.12 }}
            >
              {milestones
                .filter((milestone) => milestone.horizonShort === short)
                .map((milestone) => (
                  <MilestoneButton
                    isActive={activeId === milestone.id}
                    key={milestone.id}
                    milestone={milestone}
                    onToggle={() => toggleMilestone(milestone.id)}
                  />
                ))}
            </div>
          ))}
        </div>
        <div className="mt-2 flex">
          {HORIZONS.map(({ label }) => (
            <div className="flex-1 text-center" key={label}>
              <span className="text-muted-foreground text-[10px]">{label}</span>
            </div>
          ))}
        </div>
        <div className="mt-1 flex items-center gap-1">
          <div aria-hidden className="bg-primary h-2 w-[2px] rounded-full" />
          <span className="text-primary text-[10px]">Today</span>
        </div>
      </div>
      <MilestonePanel
        isOpen={milestones.some((milestone) => milestone.id === activeId)}
        milestone={milestones.find((milestone) => milestone.id === shownId)}
      />
    </div>
  );
}
