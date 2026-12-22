import { Skeleton } from "@ctrl-ui/react/ui/skeleton";
import { Page } from "@/components/page/page-frame";
import { SurveyFrameBar } from "@/features/surveys/components/shell/survey-bar";

const STATS = ["responses", "finished", "time"] as const;
const STEPS = ["first", "second"] as const;

/** The shape of the results, so nothing jumps when they arrive. */
export function ResultsBodySkeleton() {
  return (
    <div aria-busy="true" className="flex flex-col gap-10">
      <div className="border-line grid grid-cols-2 items-end gap-x-6 gap-y-6 border-y py-5 lg:grid-cols-[1fr_1fr_1fr_16.5rem] lg:gap-x-10">
        {STATS.map((stat) => (
          <div className="flex flex-col gap-3 py-1" key={stat}>
            <Skeleton className="h-6 w-16" />
            <Skeleton className="h-3 w-28 max-w-full" />
          </div>
        ))}
        <Skeleton className="h-8.5 w-full max-lg:col-span-2" />
      </div>
      {STEPS.map((step) => (
        <div className="flex gap-4 pb-14 md:gap-7.5" key={step}>
          <Skeleton className="size-6.5 shrink-0" shape="circle" />
          <div className="flex flex-1 flex-col gap-8 lg:flex-row lg:gap-12">
            <div className="flex flex-col gap-3 lg:w-66">
              <Skeleton className="h-3 w-24" />
              <Skeleton className="h-4 w-60 max-w-full" />
              <Skeleton className="mt-2 h-10 w-24" />
            </div>
            <Skeleton className="h-36 flex-1" />
          </div>
        </div>
      ))}
      <output className="sr-only">Loading the results</output>
    </div>
  );
}

export function ResultsSkeleton({ orgSlug }: { orgSlug: string }) {
  return (
    <Page
      bar={<SurveyFrameBar orgSlug={orgSlug} />}
      summary={null}
      title={<Skeleton className="h-8 w-64 max-w-full" />}
    >
      <ResultsBodySkeleton />
    </Page>
  );
}
