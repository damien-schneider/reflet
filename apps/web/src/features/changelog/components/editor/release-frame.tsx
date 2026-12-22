import { ButtonLink } from "@ctrl-ui/react/ui/button";
import { Skeleton } from "@ctrl-ui/react/ui/skeleton";
import { NotePencil } from "@phosphor-icons/react";
import Link from "next/link";
import { DetailPage } from "@/components/page/detail-page";
import { TopBar } from "@/components/page/top-bar";
import { EmptyState } from "@/components/state/empty-state";
import { changelogLinks } from "@/features/changelog/lib/releases/release-links";

interface ReleaseBarProps {
  actions?: React.ReactNode;
  label: string;
  orgSlug: string;
}

/** "← Changelog / Draft 4.2" */
export function ReleaseBar({ actions, label, orgSlug }: ReleaseBarProps) {
  const { list } = changelogLinks(orgSlug);
  return (
    <TopBar
      actions={actions}
      back={{ href: list, label: "Changelog" }}
      crumbs={[{ href: list, label: "Changelog" }, { label }]}
    />
  );
}

/** Holds the place of the two panes, so nothing jumps when they arrive. */
export function ReleaseSkeleton({ orgSlug }: { orgSlug: string }) {
  return (
    <DetailPage
      aside={
        <div aria-hidden="true" className="flex flex-col gap-4">
          <Skeleton className="h-6 w-1/2" />
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-40 w-full" />
        </div>
      }
      asideLabel="Publish"
      bar={<ReleaseBar label="Release" orgSlug={orgSlug} />}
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
  return (
    <DetailPage bar={<ReleaseBar label="Not found" orgSlug={orgSlug} />}>
      <EmptyState
        action={
          <ButtonLink
            render={<Link href={changelogLinks(orgSlug).list} />}
            variant="surface"
          >
            See all releases
          </ButtonLink>
        }
        className="my-auto"
        description="Somebody may have deleted it."
        icon={<NotePencil aria-hidden="true" />}
        title="This release is gone"
      />
    </DetailPage>
  );
}
