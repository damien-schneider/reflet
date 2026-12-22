import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { DOCS_PAGES } from "@/components/docs/catalogue/navigation";
import { minutesToRead } from "@/features/blog/lib/post-sections";
import { REFLET_FEATURES } from "@/features/blog/lib/reflet-features";
import { blogPostMetaSchema, getBlogSlugs, readBlogSource } from "@/lib/blog";
import { TEAM_AUTHOR } from "@/lib/seo-config";

const META = /^export const meta = \{\n([\s\S]*?)^\};$/m;
const TEXT_FIELD = /^ {2}(\w+):\s+"((?:[^"\\]|\\.)*)",$/gm;
const FENCED_CODE = /^```[\s\S]*?^```/gm;
const FRONT = /^[\s\S]*?^export default function[\s\S]*?^\}$/m;
const LINK = /\]\((\/[^)]*)\)/g;
const ANSWERS = /competitor=\{\{([\s\S]*?)\}\}/;
const ANSWER = /(\w+): "(yes|partial|no)"/g;
const MINUTES = /^(\d+) min read$/;

const SHOUTING = /—|(?<![!=\]])!(?![[=])/;
const OPEN_SOURCE_REFLET =
  /Reflet(?:’s|'s)? (?:is|repository is) (?:an )?open[ -]source|open[ -]source (?:alternative|repository|Reflet)/i;
/** Integrations Reflet does not have, said as if it did. */
const NO_SUCH_INTEGRATION =
  /Reflet (?:covers|connects to|syncs with|works with) (?:Slack|Discord|Jira|Linear|Intercom)/i;
const BORROWED_STATISTIC = /\b(?:research|studies) (?:consistently )?shows?\b/i;

const readMeta = (source: string) => {
  const fields = META.exec(source)?.[1] ?? "";
  return blogPostMetaSchema
    .partial({ tags: true })
    .parse(
      Object.fromEntries(
        Array.from(fields.matchAll(TEXT_FIELD), ([, name = "", value]) => [
          name,
          value,
        ])
      )
    );
};

const posts = getBlogSlugs().map((slug) => {
  const source = readBlogSource(slug);
  return {
    meta: readMeta(source),
    prose: source.replace(FRONT, "").replace(FENCED_CODE, ""),
    slug,
    source,
  };
});

function linkExists(href: string): boolean {
  const [address = "", section] = href.split("#");
  if (address.startsWith("/docs")) {
    const page = DOCS_PAGES.find((entry) => entry.href === address);
    return section
      ? Boolean(page?.sections.some(({ id }) => id === section))
      : page !== undefined;
  }
  if (address.startsWith("/blog/")) {
    return posts.some(({ slug }) => address === `/blog/${slug}`);
  }
  return ["(marketing)", "(app)"].some((group) =>
    fs.existsSync(path.join(process.cwd(), "app", group, address, "page.tsx"))
  );
}

it("keeps all the addresses that other sites link to", () => {
  expect(posts).toHaveLength(25);
});

it("has one post to start with", () => {
  expect(
    posts.filter(({ source }) => source.includes("  featured: true,"))
  ).toHaveLength(1);
});

describe.each(posts)("$slug", ({ meta, prose, slug, source }) => {
  it("is signed, and never updated before it was written", () => {
    expect(["Damien Schneider", TEAM_AUTHOR]).toContain(meta.author);
    expect((meta.updated ?? meta.date) >= meta.date).toBe(true);
  });

  it("has its own address in its head", () => {
    expect(source).toContain(`path: "/blog/${slug}"`);
    expect(source).toContain(`slug="${slug}"`);
  });

  it("says how long it takes", () => {
    const stated = Number(MINUTES.exec(meta.readingTime)?.[1]);
    expect(Math.abs(stated - minutesToRead(source))).toBeLessThanOrEqual(1);
  });

  it("speaks calmly", () => {
    const loud = prose.split("\n").filter((line) => SHOUTING.test(line));
    expect(loud).toEqual([]);
    expect(`${meta.title} ${meta.description}`).not.toMatch(SHOUTING);
  });

  it("is true about Reflet and invents no research", () => {
    const text = `${meta.title} ${meta.description} ${prose}`;
    expect(text).not.toMatch(OPEN_SOURCE_REFLET);
    expect(text).not.toMatch(NO_SUCH_INTEGRATION);
    expect(text).not.toMatch(BORROWED_STATISTIC);
  });

  it("links only to pages that exist", () => {
    const links = Array.from(prose.matchAll(LINK), ([, href = ""]) => href);
    expect(links.filter((href) => !linkExists(href))).toEqual([]);
  });
});

describe.each(posts.filter(({ meta }) => meta.category === "comparison"))(
  "$slug, as a comparison",
  ({ meta, prose }) => {
    it("names the other product, everywhere the same", () => {
      expect(meta.competitor).toBeTruthy();
      expect(prose).toContain(`competitorName="${meta.competitor}"`);
    });

    it("answers for features we know", () => {
      const answers = ANSWERS.exec(prose)?.[1] ?? "";
      const known = new Set<string>(REFLET_FEATURES.map(({ id }) => id));
      const asked = Array.from(answers.matchAll(ANSWER), ([, id = ""]) => id);
      expect(asked.length).toBeGreaterThan(5);
      expect(asked.filter((id) => !known.has(id))).toEqual([]);
    });

    it("says when the other product is the better choice", () => {
      expect(prose).toContain(`## Where ${meta.competitor} fits better`);
    });
  }
);
