import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  DOCS_PAGES,
  neighborsOf,
} from "@/components/docs/catalogue/navigation";
import { findDocs } from "@/components/docs/search/find-docs";

const WEB_APP = path.resolve(import.meta.dirname, "../../../..");
const REPOSITORY = path.resolve(WEB_APP, "../..");
const SOURCE_FILE = /\.tsx?$/;
const TEST_FILE = /__tests__|\.test\./;

const readFolder = (root: string, folder: string) =>
  readdirSync(path.join(root, folder), { recursive: true })
    .map(String)
    .filter((file) => SOURCE_FILE.test(file) && !TEST_FILE.test(file))
    .map((file) => ({
      file: path.join(folder, file),
      text: readFileSync(path.join(root, folder, file), "utf8"),
    }));

const DOCS_SOURCES = [
  ...readFolder(WEB_APP, "app/(marketing)/docs"),
  ...readFolder(WEB_APP, "src/components/docs"),
];

const pageFile = (href: string) =>
  path.join(WEB_APP, "app/(marketing)", href, "page.tsx");

describe("the catalogue of the docs", () => {
  it("names pages that exist, once each", () => {
    expect(
      DOCS_PAGES.filter(({ href }) => !existsSync(pageFile(href)))
    ).toEqual([]);
    expect(new Set(DOCS_PAGES.map(({ href }) => href)).size).toBe(
      DOCS_PAGES.length
    );
  });

  it("never gives two sections of a page the same id", () => {
    for (const { href, sections } of DOCS_PAGES) {
      const ids = sections.map(({ id }) => id);
      expect(new Set(ids).size, href).toBe(ids.length);
    }
  });

  it("walks from page to page in the order of the menu", () => {
    expect(neighborsOf("/docs").previous).toBeUndefined();
    expect(neighborsOf("/docs").next?.href).toBe("/docs/using-reflet");
    expect(neighborsOf("/docs/cli").next).toBeUndefined();
    expect(neighborsOf("/docs/nowhere")).toEqual({});
  });
});

const OPEN_SOURCE = /open[\s-]source/i;
const DOCS_LINK = /["(](?<page>\/docs[a-z/-]*)(?:#(?<section>[a-z-]+))?[")]/g;

describe("links inside the docs", () => {
  it("lead to a page and a section that exist", () => {
    const sections = new Map(
      DOCS_PAGES.map((page) => [
        page.href,
        new Set(page.sections.map(({ id }) => id)),
      ])
    );
    const isMissing = ({ page, section }: Partial<Record<string, string>>) => {
      const known = sections.get(page ?? "");
      return !(known && (section === undefined || known.has(section)));
    };
    const isSubsection = (id: string | undefined) =>
      DOCS_SOURCES.some(({ text }) => text.includes(`id="${id}"`));
    const missing = DOCS_SOURCES.flatMap(({ file, text }) =>
      [...text.matchAll(DOCS_LINK)]
        .filter(
          ({ groups = {} }) =>
            isMissing(groups) && !isSubsection(groups.section)
        )
        .map(([link]) => `${file}: ${link}`)
    );

    expect(missing).toEqual([]);
  });
});

const ENDPOINT = /"(?:GET|POST) (?<path>\/[a-z/-]+)/g;

describe("what the docs promise", () => {
  const backend = readFolder(REPOSITORY, "packages/backend/convex")
    .map(({ text }) => text)
    .join("\n");

  it("only lists endpoints the backend answers", () => {
    const unknown = DOCS_SOURCES.filter(({ file }) =>
      file.includes("docs/api/")
    ).flatMap(({ file, text }) => {
      const base = file.includes("admin-") ? "/api/v1/admin" : "/api/v1";
      return [...text.matchAll(ENDPOINT)]
        .map(({ groups }) => `${base}${groups?.path}`)
        .filter((endpoint) => !backend.includes(`"${endpoint}"`));
    });

    expect(unknown).toEqual([]);
  });

  it("calls the license what it is", () => {
    const claims = DOCS_SOURCES.filter(({ text }) =>
      OPEN_SOURCE.test(text)
    ).map(({ file }) => file);

    expect(claims).toEqual([]);
  });
});

describe("searching the docs", () => {
  const titles = (query: string) => findDocs(query).map(({ title }) => title);

  it("lists the pages before anything is typed", () => {
    expect(findDocs("  ")).toHaveLength(DOCS_PAGES.length);
  });

  it("finds a page by its name first", () => {
    expect(findDocs("webhooks")[0]?.href).toBe("/docs/webhooks");
  });

  it("finds a section by a name people know from the code", () => {
    expect(findDocs("RefletSurveys").map(({ href }) => href)).toContain(
      "/docs/sdk/surveys#setup"
    );
    expect(findDocs("429").map(({ href }) => href)).toContain(
      "/docs/api#rate-limiting"
    );
  });

  it("needs every word", () => {
    expect(titles("rest api rate limits")).toContain("Rate limits");
    expect(titles("webhooks nonsense")).toEqual([]);
  });
});
