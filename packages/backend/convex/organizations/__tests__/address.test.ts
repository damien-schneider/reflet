/// <reference types="vite/client" />
import { expect, test } from "vitest";
import { api } from "../../_generated/api";
import { setupTest } from "../../test.helpers";

const RANDOM_ADDRESS = /^dashboard-[a-z0-9]{6}$/;

const signedIn = () => {
  const user = { _id: "creator", email: "creator@example.com" };
  const t = setupTest({ authUsers: [user] });
  return {
    creator: t.withIdentity({ sessionId: user._id, subject: user._id }),
    t,
  };
};

test("shows the address a name gets while it is free", async () => {
  const { creator } = signedIn();
  expect(
    await creator.query(api.organizations.address.forName, {
      name: "Acme Labs",
    })
  ).toEqual({ isTaken: false, slug: "acme-labs" });
});

test("offers the next free number, and creating with it works", async () => {
  const { creator } = signedIn();
  for (const slug of ["acme", "acme-2"]) {
    const address = await creator.query(api.organizations.address.forName, {
      name: "Acme",
    });
    expect(address).toEqual({ isTaken: slug !== "acme", slug });
    const created = await creator.mutation(api.organizations.mutations.create, {
      name: "Acme",
      slug: address?.slug,
    });
    expect(created.slug).toBe(slug);
  }
});

test("a reserved name gets an address of its own", async () => {
  const { creator } = signedIn();
  const address = await creator.query(api.organizations.address.forName, {
    name: "Dashboard",
  });
  expect(address?.isTaken).toBe(true);
  expect(address?.slug).toMatch(RANDOM_ADDRESS);
});

test("says nothing without a name or a signed-in person", async () => {
  const { creator, t } = signedIn();
  expect(
    await creator.query(api.organizations.address.forName, { name: " -- " })
  ).toBeNull();
  expect(
    await t.query(api.organizations.address.forName, { name: "Acme" })
  ).toBeNull();
});
