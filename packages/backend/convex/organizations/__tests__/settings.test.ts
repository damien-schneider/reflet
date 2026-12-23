/// <reference types="vite/client" />
import { describe, expect, test } from "vitest";
import { api } from "../../_generated/api";
import { setupTest } from "../../test.helpers";

const OWNER = { _id: "user_owner", email: "owner@example.com" };

const setup = async (stripeSubscriptionStatus: string | null = null) => {
  const t = setupTest({ authUsers: [OWNER], stripeSubscriptionStatus });
  const owner = t.withIdentity({ sessionId: OWNER._id, subject: OWNER._id });
  const { id } = await owner.mutation(api.organizations.mutations.create, {
    name: "Acme",
    slug: "acme",
  });
  const readOrg = () => t.run((ctx) => ctx.db.get(id));
  return { id, owner, readOrg, t };
};

describe("organization settings update", () => {
  test("removing the logo clears it from the organization", async () => {
    const { id, owner, readOrg } = await setup();
    await owner.mutation(api.organizations.mutations.update, {
      id,
      logo: "https://cdn.example.com/logo.png",
    });

    await owner.mutation(api.organizations.mutations.update, {
      id,
      logo: null,
    });

    expect((await readOrg())?.logo).toBeUndefined();
  });

  test("a free organization cannot hide the Reflet branding", async () => {
    const { id, owner, readOrg } = await setup();

    await expect(
      owner.mutation(api.organizations.mutations.update, {
        hideBranding: true,
        id,
      })
    ).rejects.toThrow("Custom branding requires a Pro subscription");
    expect((await readOrg())?.hideBranding).toBeUndefined();
  });

  test("the main color has to be one a page can use", async () => {
    const { id, owner, readOrg } = await setup("active");
    const paint = (primaryColor: string) =>
      owner.mutation(api.organizations.mutations.update, { id, primaryColor });

    await expect(paint("red; background: url(x)")).rejects.toThrow(
      "Enter the primary color as a hex value, like #5c6d4f."
    );
    await paint(" #5c6d4f ");

    expect((await readOrg())?.primaryColor).toBe("#5c6d4f");
  });

  test("a Pro organization hides the branding on its public pages", async () => {
    const { id, owner } = await setup("active");

    await owner.mutation(api.organizations.mutations.update, {
      hideBranding: true,
      id,
    });

    const features = await owner.query(
      api.billing.queries.getPublicPlanFeatures,
      { organizationId: id }
    );
    expect(features.hideBranding).toBe(true);
  });

  test("a blank name is rejected and the saved name is trimmed", async () => {
    const { id, owner, readOrg } = await setup();

    await expect(
      owner.mutation(api.organizations.mutations.update, { id, name: "   " })
    ).rejects.toThrow("Name can’t be empty");

    await owner.mutation(api.organizations.mutations.update, {
      id,
      name: "  Acme Labs  ",
    });
    expect((await readOrg())?.name).toBe("Acme Labs");
  });

  test("a slug that collides with an app route is reserved", async () => {
    const { id, owner } = await setup();

    await expect(
      owner.mutation(api.organizations.mutations.update, {
        id,
        slug: "custom-domain",
      })
    ).rejects.toThrow("This slug is reserved");
  });
});

describe("branding after the plan changes", () => {
  const publishWithColor = async (stripeSubscriptionStatus: string | null) => {
    const context = await setup(stripeSubscriptionStatus);
    // The color was saved while the organization was on Pro.
    await context.t.run((ctx) =>
      ctx.db.patch(context.id, { isPublic: true, primaryColor: "#ff0000" })
    );
    return context;
  };

  test("a lapsed organization’s public pages fall back to the default color", async () => {
    const { owner, t } = await publishWithColor(null);

    const visitorView = await t.query(api.organizations.queries.getBySlug, {
      slug: "acme",
    });
    expect(visitorView?.primaryColor).toBeUndefined();

    const ownerView = await owner.query(api.organizations.queries.getBySlug, {
      slug: "acme",
    });
    expect(ownerView?.primaryColor).toBeUndefined();
    expect(
      ownerView?.role === null ? undefined : ownerView?.savedPrimaryColor
    ).toBe("#ff0000");
  });

  test("a Pro organization’s public pages use its color", async () => {
    const { t } = await publishWithColor("active");

    const visitorView = await t.query(api.organizations.queries.getBySlug, {
      slug: "acme",
    });
    expect(visitorView?.primaryColor).toBe("#ff0000");
  });
});

describe("renaming the organization slug", () => {
  const renameToAcmeLabs = async () => {
    const context = await setup();
    await context.t.run((ctx) => ctx.db.patch(context.id, { isPublic: true }));
    await context.owner.mutation(api.organizations.mutations.update, {
      id: context.id,
      slug: "acme-labs",
    });
    return context;
  };

  test("links with the old slug still find the organization", async () => {
    const { id, t } = await renameToAcmeLabs();

    const visitorView = await t.query(api.organizations.queries.getBySlug, {
      slug: "acme",
    });
    expect(visitorView?._id).toBe(id);
    expect(visitorView?.slug).toBe("acme-labs");
  });

  test("another organization cannot take over the old slug", async () => {
    const { owner } = await renameToAcmeLabs();
    const { id: otherId } = await owner.mutation(
      api.organizations.mutations.create,
      { name: "Beta", slug: "beta" }
    );

    await expect(
      owner.mutation(api.organizations.mutations.update, {
        id: otherId,
        slug: "acme",
      })
    ).rejects.toThrow("This slug is already taken");
  });

  test("the organization can go back to its old slug", async () => {
    const { id, owner, t } = await renameToAcmeLabs();

    await owner.mutation(api.organizations.mutations.update, {
      id,
      slug: "acme",
    });

    const viaPrevious = await t.query(api.organizations.queries.getBySlug, {
      slug: "acme-labs",
    });
    expect(viaPrevious?.slug).toBe("acme");
  });
});
