import { Skeleton } from "@ctrl-ui/react/ui/skeleton";
import { ListSkeleton } from "@/components/list/list-skeleton";
import { Page } from "@/components/page/page-frame";

/** Stands in for a page while we find out who is here. */
export function PageLoading() {
  return (
    <div aria-busy="true" className="flex min-h-0 flex-1 flex-col">
      <Page
        summary={null}
        title={
          <>
            <span className="sr-only">Loading</span>
            <Skeleton aria-hidden="true" className="mt-1.5 h-6 w-36" />
          </>
        }
      >
        <ListSkeleton label="Loading dashboard" shape="request" />
      </Page>
    </div>
  );
}
