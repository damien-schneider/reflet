import { Skeleton } from "@ctrl-ui/react/ui/skeleton";
import { SurveyFrameBar } from "@/features/surveys/components/shell/survey-bar";

const ROWS = [
  { id: "start", width: "w-12" },
  { id: "first", width: "w-40" },
  { id: "second", width: "w-32" },
  { id: "third", width: "w-36" },
  { id: "ending", width: "w-20" },
] as const;

/** The panes stand where they will be, so nothing jumps when the survey arrives. */
export function EditorSkeleton({ orgSlug }: { orgSlug: string }) {
  return (
    <div className="bg-background flex min-h-0 min-w-0 flex-1 flex-col">
      <div className="border-line shrink-0 border-b">
        <SurveyFrameBar orgSlug={orgSlug} />
      </div>
      <div aria-busy="true" className="flex min-h-0 flex-1">
        <span className="sr-only" role="status">
          Loading the survey
        </span>
        <div className="border-line flex w-full shrink-0 flex-col px-2 pt-3 lg:w-64 lg:border-e xl:w-70">
          {ROWS.map(({ id, width }) => (
            <div className="flex h-10 items-center gap-2.5 ps-5" key={id}>
              <Skeleton className="size-6.5" shape="circle" />
              <Skeleton className={`h-3 ${width}`} />
            </div>
          ))}
        </div>
        <div className="bg-well flex-1 max-lg:hidden" />
      </div>
    </div>
  );
}
