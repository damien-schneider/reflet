"use client";

import { Heading } from "@ctrl-ui/react/ui/typography";
import { useSyncExternalStore } from "react";
import { GuideRows } from "@/components/docs/page/guide-rows";
import type { KnownPage } from "@/features/not-found/lib/closest-pages";
import { closestPages } from "@/features/not-found/lib/closest-pages";

const subscribe = () => () => undefined;
const readPath = () => window.location.pathname;
/** The page is built once for every address, so the server knows none. */
const readPathOnServer = () => "";

interface NearbyPagesProps {
  pages: readonly KnownPage[];
  usual: readonly KnownPage[];
}

/** Pages with an address like the one that failed, or the usual ones. */
export function NearbyPages({ pages, usual }: NearbyPagesProps) {
  const path = useSyncExternalStore(subscribe, readPath, readPathOnServer);
  const close = closestPages(path, pages);
  const hasMatch = close.length > 0;

  return (
    <section aria-labelledby="nearby-pages" className="flex flex-col gap-2">
      <Heading id="nearby-pages" level={2} size="heading-4">
        {hasMatch ? "Were you looking for this?" : "Good places to go on"}
      </Heading>
      <GuideRows guides={hasMatch ? close : usual} />
    </section>
  );
}
