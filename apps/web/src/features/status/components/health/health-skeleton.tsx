import { Skeleton } from "@ctrl-ui/react/ui/skeleton";
import { Page } from "@/components/page/page-frame";
import { SectionHead } from "@/components/page/section/section-head";
import { PAGE_NAMES } from "@/features/dashboard/lib/navigation/page-names";

const ROWS = ["w-20", "w-24", "w-28", "w-16"] as const;

/** The shape of the page, so nothing jumps when the monitors arrive. */
export function HealthSkeleton() {
  return (
    <Page summary={null} title={PAGE_NAMES["/status"]}>
      <div aria-busy="true" className="flex flex-col gap-6.5">
        <SectionHead title="Monitors" />
        {ROWS.map((width) => (
          <div className="flex flex-col gap-2" key={width}>
            <div className="flex h-5 items-center justify-between">
              <Skeleton className={`h-2.5 ${width}`} />
              <Skeleton className="h-2.5 w-24" />
            </div>
            <div className="flex h-6 items-center">
              <Skeleton className="h-1 w-full" />
            </div>
          </div>
        ))}
        <output className="sr-only">Loading your monitors</output>
      </div>
    </Page>
  );
}
