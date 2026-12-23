import { Skeleton } from "@ctrl-ui/react/ui/skeleton";
import { DetailPage } from "@/components/page/detail-page";
import { MissingPage } from "@/components/page/missing-page";
import { TopBar } from "@/components/page/top-bar";
import {
  PAGE_NAMES,
  pageLink,
} from "@/features/dashboard/lib/navigation/page-names";

interface ReleaseBarProps {
  actions?: React.ReactNode;
  label: string;
  orgSlug: string;
  /** The title of the release, once it has one. */
  title?: string;
}

/** "← Releases / Draft 4.2" */
export function ReleaseBar({
  actions,
  label,
  orgSlug,
  title,
}: ReleaseBarProps) {
  const list = pageLink(orgSlug, "/changelog");
  return (
    <TopBar
      actions={actions}
      back={list}
      crumbs={[list, { label }]}
      tabName={title || label}
    />
  );
}

/** Holds the place of the two panes, so nothing jumps when they arrive. */
export function ReleaseSkeleton({ orgSlug }: { orgSlug: string }) {
  return (
    <DetailPage
      aside={
        <div aria-hidden="true" className="flex flex-col gap-4">
          <div className="flex h-7.5 items-center">
            <Skeleton className="h-3 w-16" />
          </div>
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-40 w-full" />
        </div>
      }
      asideLabel="Publish"
      bar={
        <ReleaseBar label={PAGE_NAMES["/changelog/*/edit"]} orgSlug={orgSlug} />
      }
    >
      <div aria-busy="true" className="flex flex-col gap-4 pt-20">
        <span className="sr-only" role="status">
          Loading the release
        </span>
        <Skeleton className="h-4 w-40" />
        <Skeleton className="h-10 w-3/5" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-11/12" />
      </div>
    </DetailPage>
  );
}

export function ReleaseNotFound({ orgSlug }: { orgSlug: string }) {
  return <MissingPage list={pageLink(orgSlug, "/changelog")} thing="release" />;
}
