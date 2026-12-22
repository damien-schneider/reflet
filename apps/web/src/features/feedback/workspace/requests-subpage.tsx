"use client";

import { useAtomValue } from "jotai";
import { useRouter } from "next/navigation";
import type { ReactNode, Ref } from "react";
import { useHotkeys } from "react-hotkeys-hook";
import { Page } from "@/components/page/page-frame";
import { TopBar } from "@/components/page/top-bar";
import { isInPopup } from "@/features/feedback/workspace/page-keys";
import { requestsHref } from "@/features/feedback/workspace/request-links";
import { listVisitAtom } from "@/store/requests";

interface RequestsSubpageProps {
  actions?: ReactNode;
  children: ReactNode;
  /** The name of the page in the top bar. */
  crumb: string;
  slug: string;
  summary?: ReactNode;
  title: string;
  viewportRef?: Ref<HTMLDivElement>;
  width?: "list" | "reading";
}

/** A page next to All requests. Escape goes back to the list as it was. */
export function RequestsSubpage({
  crumb,
  slug,
  ...page
}: RequestsSubpageProps) {
  const router = useRouter();
  const { href } = useAtomValue(listVisitAtom);
  const listHref = href ?? requestsHref(slug);
  useHotkeys("escape", () => router.push(listHref), {
    ignoreEventWhen: isInPopup,
  });
  return (
    <Page
      bar={
        <TopBar
          back={{ href: listHref, label: "all requests" }}
          crumbs={[{ href: listHref, label: "All requests" }, { label: crumb }]}
        />
      }
      {...page}
    />
  );
}
