import { Skeleton } from "@ctrl-ui/react/ui/skeleton";
import { ListSkeleton } from "@/components/list/list-skeleton";

/** Same places as the header and the first messages, so nothing moves. */
export function ConversationSkeleton() {
  return (
    <div className="mx-auto flex w-full max-w-180 flex-col gap-8 px-4 pt-5.5 md:px-0">
      <div aria-hidden="true" className="flex items-center gap-3">
        <Skeleton className="size-8" shape="circle" />
        <div className="flex flex-1 flex-col gap-1.5">
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-3 w-44" />
        </div>
        <Skeleton className="h-7.5 w-36" />
      </div>
      <ListSkeleton label="Loading the conversation" rows={3} shape="message" />
    </div>
  );
}
