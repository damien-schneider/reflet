import { Skeleton } from "@ctrl-ui/react/ui/skeleton";

/** The card of one request, before it is known. */
export function ReviewSkeleton() {
  return (
    <div role="status">
      <span className="sr-only">Loading the review queue</span>
      <div className="bg-card shadow-raised flex flex-col rounded-xl">
        <div className="bg-well border-line flex h-10 items-center rounded-t-xl border-b px-6">
          <Skeleton className="h-2.5 w-56 max-w-full" />
        </div>
        <div className="flex min-h-56 flex-col gap-4 px-6 py-6">
          <Skeleton className="h-5 w-80 max-w-full" />
          <div className="flex items-center gap-2">
            <Skeleton className="size-6" shape="circle" />
            <Skeleton className="h-2.5 w-40" />
          </div>
          <div className="flex flex-col gap-2.5 pt-1">
            <Skeleton className="h-3 w-full" />
            <Skeleton className="h-3 w-4/5" />
          </div>
        </div>
        <div className="border-line flex h-15 items-center justify-between border-t px-6">
          <Skeleton className="h-3 w-14" />
          <Skeleton className="h-3 w-40" />
        </div>
      </div>
    </div>
  );
}
