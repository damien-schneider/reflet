import { docsPageTitle } from "@/components/docs/catalogue/docs-page-entry";
import { DOCS_PAGES } from "@/components/docs/catalogue/navigation";
import { START_PAGES } from "@/components/docs/catalogue/start-pages";
import type { KnownPage } from "@/features/not-found/lib/closest-pages";
import { getAllBlogPosts } from "@/lib/blog";

/** Where most people want to go. */
export const USUAL_PAGES: readonly KnownPage[] = [
  {
    description: "Your requests, roadmap and releases",
    href: "/dashboard",
    title: "Your workspace",
  },
  {
    description: "Widgets, SDK, API and CLI",
    href: "/docs",
    title: "Documentation",
  },
  {
    description: "What Reflet does, from the first request to the release",
    href: "/features",
    title: "Features",
  },
  {
    description: "What is free, and what Pro adds",
    href: "/pricing",
    title: "Pricing",
  },
];

const OTHER_PAGES: readonly KnownPage[] = [
  {
    description: "GitHub, webhooks, the API and what is planned",
    href: "/integrations",
    title: "Integrations",
  },
  {
    description: "Where your data lives and who can read it",
    href: "/security",
    title: "Security",
  },
  {
    description: "Guides on feedback, roadmaps and release notes",
    href: "/blog",
    title: "Blog",
  },
  {
    description: "What we store and why",
    href: "/privacy",
    title: "Privacy",
  },
  {
    description: "The agreement between you and Reflet",
    href: "/terms",
    title: "Terms",
  },
  {
    description: "Use your email, Google or GitHub",
    href: "/auth/sign-in",
    title: "Sign in",
  },
  {
    description: "Free, without a card",
    href: "/auth/sign-up",
    title: "Create an account",
  },
];

/** Every public page a mistyped address may stand for. */
export async function knownPages(): Promise<KnownPage[]> {
  const posts = await getAllBlogPosts();
  return [
    ...USUAL_PAGES,
    ...OTHER_PAGES,
    ...DOCS_PAGES.filter(({ href }) => href !== START_PAGES.overview.href).map(
      (page) => ({
        description: page.summary,
        href: page.href,
        title: docsPageTitle(page),
      })
    ),
    ...posts.map(({ meta, slug }) => ({
      description: meta.description,
      href: `/blog/${slug}`,
      title: meta.title,
    })),
  ];
}
