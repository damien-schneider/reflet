import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import type { StageStatus, WorkspaceStage } from "@/lib/stage";
import { orderStages } from "@/lib/stage";

export interface GitHubLabel {
  color: string;
  description: string | null;
  id: string;
  name: string;
}

export interface MappingDraft {
  autoSync: boolean;
  defaultStatus?: StageStatus;
  githubLabelColor?: string;
  githubLabelName: string;
  syncClosedIssues: boolean;
  targetTagId?: Id<"tags">;
}

/**
 * One stage per status an imported issue can take. Imports land in the first
 * stage of a status, so that is the one offered.
 */
export function importStages<Stage extends WorkspaceStage>(
  stages: readonly Stage[]
): Stage[] {
  const seen = new Set<StageStatus>();
  return orderStages(stages).filter((stage) => {
    const isFirst = !seen.has(stage.semanticStatus);
    seen.add(stage.semanticStatus);
    return isFirst;
  });
}

interface MappingFacts {
  autoSync: boolean;
  stageName: string | undefined;
  syncClosedIssues?: boolean;
  tagName?: string;
}

/** "Lands in Backlog, tagged Bug. Only when you sync, closed issues included." */
export function describeMapping({
  autoSync,
  stageName,
  syncClosedIssues,
  tagName,
}: MappingFacts): string {
  const where = stageName
    ? `Lands in ${stageName}`
    : "Lands in the default stage";
  const tag = tagName ? `, tagged ${tagName}` : "";
  const when = autoSync
    ? "New issues come in by themselves"
    : "Only when you sync";
  const closed = syncClosedIssues ? ", closed issues included" : "";
  return `${where}${tag}. ${when}${closed}.`;
}
