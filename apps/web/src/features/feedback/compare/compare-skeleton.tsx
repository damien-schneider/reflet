import { Skeleton } from "@ctrl-ui/react/ui/skeleton";

function CardSkeleton() {
  return (
    <div className="border-line flex min-h-58 flex-1 flex-col gap-4 rounded-xl border px-6 py-5">
      <Skeleton className="h-3 w-20" />
      <Skeleton className="h-5 w-3/5" />
      <Skeleton className="h-3.5 w-full" />
      <Skeleton className="h-3.5 w-4/5" />
      <div className="mt-auto flex items-center gap-2.5">
        <Skeleton className="size-7" shape="circle" />
        <Skeleton className="h-3 w-28" />
      </div>
    </div>
  );
}

export function CompareSkeleton() {
  return (
    <div role="status">
      <span className="sr-only">Loading the requests</span>
      <div aria-hidden="true" className="flex max-md:flex-col max-md:gap-12">
        <CardSkeleton />
        <div className="w-22 max-md:hidden" />
        <CardSkeleton />
      </div>
    </div>
  );
}
