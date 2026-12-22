import type { Icon } from "@phosphor-icons/react";
import {
  ClockCounterClockwise,
  GithubLogo,
  PencilSimpleLine,
  Sparkle,
} from "@phosphor-icons/react";
import type { ReleaseRow } from "@/features/changelog/lib/releases/release-copy";

/** Where the text of a release came from. */
export const RELEASE_ORIGINS: Record<
  ReleaseRow["origin"],
  { icon: Icon; label: string }
> = {
  ai: { icon: Sparkle, label: "Drafted by AI from your commits" },
  github: { icon: GithubLogo, label: "From a GitHub release" },
  import: { icon: ClockCounterClockwise, label: "From your git history" },
  written: { icon: PencilSimpleLine, label: "Written here" },
};
