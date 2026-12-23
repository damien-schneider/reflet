import { Skeleton } from "@ctrl-ui/react/ui/skeleton";
import { ListSkeleton } from "@/components/list/list-skeleton";
import { DetailPage } from "@/components/page/detail-page";
import { TopBar } from "@/components/page/top-bar";
import { PAGE_NAMES } from "@/features/dashboard/lib/navigation/page-names";
import type { BackLink } from "@/features/feedback/request/use-neighbours";

function AnswerSkeleton() {
  return (
    <div aria-hidden="true" className="flex flex-col gap-8">
      <div className="flex h-7.5 items-center justify-between">
        <Skeleton className="h-3 w-20" />
        <Skeleton className="h-3 w-28" />
      </div>
      <div className="flex flex-col gap-2.5">
        <div className="flex h-8 items-center">
          <Skeleton className="h-3.5 w-24" />
        </div>
        <Skeleton className="h-1.5 w-full" />
        <div className="flex h-5 items-center">
          <Skeleton className="h-2.5 w-32" />
        </div>
      </div>
      <Skeleton className="h-16 w-full" />
      <Skeleton className="h-12 w-full" />
    </div>
  );
}

/** Laid out like the request, so nothing moves when it arrives. */
export function RequestSkeleton({ back }: { back: BackLink }) {
  const name = PAGE_NAMES["/feedback/*"];
  return (
    <DetailPage
      aside={<AnswerSkeleton />}
      asideLabel="Our answer"
      bar={
        <TopBar back={back} crumbs={[back, { label: name }]} tabName={name} />
      }
    >
      <div aria-hidden="true" className="flex flex-col">
        <div className="flex h-10 items-center">
          <Skeleton className="h-6 w-80 max-w-full" />
        </div>
        <div className="mt-2 flex h-11 flex-col justify-center gap-2.5">
          <Skeleton className="h-2.5 w-52" />
          <Skeleton className="h-2.5 w-64" />
        </div>
        <div className="mt-7 flex items-center gap-2">
          <Skeleton className="size-6" shape="circle" />
          <Skeleton className="h-3 w-24" />
        </div>
        <div className="mt-4 flex flex-col gap-3">
          <Skeleton className="h-3 w-full max-w-140" />
          <Skeleton className="h-3 w-60" />
        </div>
      </div>
      <div className="mt-14">
        <ListSkeleton label="Loading the request" rows={3} shape="message" />
      </div>
    </DetailPage>
  );
}
