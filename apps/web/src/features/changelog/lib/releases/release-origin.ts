import {
  ClockCounterClockwise,
  PencilSimpleLine,
  Sparkle,
} from "@phosphor-icons/react";
import type { ComponentType } from "react";
import { GithubMark } from "@/components/brand/github-mark";
import type { ReleaseRow } from "@/features/changelog/lib/releases/release-copy";

/** Where the text of a release came from. */
export const RELEASE_ORIGINS: Record<
  ReleaseRow["origin"],
  { icon: ComponentType<{ className?: string }>; label: string }
> = {
  ai: { icon: Sparkle, label: "Drafted by AI from your commits" },
  github: { icon: GithubMark, label: "From a GitHub release" },
  import: { icon: ClockCounterClockwise, label: "From your git history" },
  written: { icon: PencilSimpleLine, label: "Written here" },
};
