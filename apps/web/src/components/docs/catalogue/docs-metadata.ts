import type { Metadata } from "next";
import type { DocsPageEntry } from "@/components/docs/catalogue/docs-page-entry";
import { docsPageTitle } from "@/components/docs/catalogue/docs-page-entry";
import { generatePageMetadata } from "@/lib/seo-config";

export const docsMetadata = (page: DocsPageEntry): Metadata =>
  generatePageMetadata({
    description: page.summary,
    keywords: ["Reflet documentation", page.label],
    path: page.href,
    title: docsPageTitle(page),
  });
