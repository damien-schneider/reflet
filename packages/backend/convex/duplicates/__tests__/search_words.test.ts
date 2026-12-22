/// <reference types="vite/client" />

import { expect, test } from "vitest";
import { api } from "../../_generated/api";
import type { Doc } from "../../_generated/dataModel";
import { setupWorkspace } from "../../feedback/__tests__/workspace.fixtures";
import { seedFeedback } from "../../test.fixtures";

const setup = async (requests: Partial<Doc<"feedback">>[]) => {
  const { member, organizationId, t } = await setupWorkspace();
  await t.run(async (ctx) => {
    for (const request of requests) {
      await seedFeedback(ctx, organizationId, { description: "", ...request });
    }
  });
  return async (text: string) => {
    const cards = await member.query(api.duplicates.compare.search, {
      organizationId,
      text,
    });
    return cards.map((card) => card.title);
  };
};

const DARK = { description: "For the night shift", title: "Dark reports" };

test("sharing the or for brings up nothing", async () => {
  const titles = await setup([
    DARK,
    { title: "Rate the answers" },
    { title: "Add a week for the calendar" },
  ]);
  expect(await titles("Pay for the app")).toEqual([]);
  expect(await titles("Add it to the")).toEqual([]);
  expect(await titles("Payer pour les autres")).toEqual([]);
});

test("one word that tells something is enough, wherever it stands", async () => {
  const titles = await setup([DARK, { title: "Invoices as a PDF" }]);
  expect(await titles("NIGHT mode, please")).toEqual(["Dark reports"]);
  expect(await titles("The PDF")).toEqual(["Invoices as a PDF"]);
});

test("the request that shares most comes first", async () => {
  const titles = await setup([
    { title: "Export everything" },
    { title: "Export the charts" },
    { description: "Charts, as an export to PDF", title: "Printing" },
  ]);
  expect(await titles("Export charts to PDF")).toEqual([
    "Printing",
    "Export the charts",
    "Export everything",
  ]);
});

test("a single word is looked up as it is typed", async () => {
  const titles = await setup([
    { title: "New week view" },
    { title: "Themes" },
    { title: "Dark mode" },
  ]);
  expect(await titles("new")).toEqual(["New week view"]);
  expect(await titles("them")).toEqual(["Themes"]);
  expect(await titles("dark mo")).toEqual(["Dark mode"]);
});

test("a long message is searched by what it is about", async () => {
  const titles = await setup([DARK, { title: "Calendar sync" }]);
  const message = `Hi there, ${"and so it was that we had to do this ".repeat(4)}: is there a calendar for our team?`;
  expect(await titles(message)).toEqual(["Calendar sync"]);
});
