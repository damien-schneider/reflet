"use client";

import { useRouter } from "next/navigation";
import type { ReactNode, Ref } from "react";
import { Page } from "@/components/page/page-frame";
import { TopBar } from "@/components/page/top-bar";
import { PAGE_NAMES } from "@/features/dashboard/lib/navigation/page-names";
import { useListHref } from "@/features/feedback/workspace/use-list-href";
import { useKeyboardShortcuts } from "@/hooks/use-keyboard-shortcuts";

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
  const list = { href: useListHref(slug), label: PAGE_NAMES[""] };
  useKeyboardShortcuts({ escape: () => router.push(list.href) });
  return (
    <Page
      bar={<TopBar back={list} crumbs={[list, { label: crumb }]} />}
      {...page}
    />
  );
}
