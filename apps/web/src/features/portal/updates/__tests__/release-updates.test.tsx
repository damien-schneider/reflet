import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Portal } from "@/features/portal/lib/portal-request";
import { ReleaseUpdates } from "@/features/portal/updates/release-updates";

const world = vi.hoisted(() => ({
  canEmail: true as boolean | undefined,
  isSubscribed: false,
  mutate: vi.fn(),
  viewer: { kind: "visitor" } as unknown,
}));

vi.mock("@reflet/backend/convex/_generated/api", () => ({
  api: {
    billing: { queries: { getPublicPlanFeatures: "plan" } },
    changelog: {
      subscriptions: {
        isSubscribed: "isSubscribed",
        subscribe: "subscribe",
        subscribeByEmail: "subscribeByEmail",
        unsubscribe: "unsubscribe",
      },
    },
  },
}));
vi.mock("convex/react", () => ({
  useMutation: (name: string) => (args: unknown) => world.mutate(name, args),
  useQuery: (name: string, args: unknown) => {
    if (args === "skip") {
      return;
    }
    return name === "plan"
      ? { canEmailSubscribers: world.canEmail }
      : world.isSubscribed;
  },
}));
vi.mock("@/features/portal/shell/nav/use-portal-viewer", () => ({
  usePortalViewer: () => world.viewer,
}));

const portal = (isPublic = true) =>
  ({
    basePath: "/acme",
    org: { _id: "org_1", isPublic, name: "Acme", slug: "acme" },
  }) as unknown as Portal;

const open = async () => {
  render(<ReleaseUpdates label="Subscribe" portal={portal()} />);
  await userEvent.click(screen.getByRole("button", { name: "Subscribe" }));
};

beforeEach(() => {
  world.canEmail = true;
  world.isSubscribed = false;
  world.mutate.mockReset().mockResolvedValue(null);
  world.viewer = { kind: "visitor" };
});

describe("following the releases", () => {
  it("takes an address from a visitor", async () => {
    await open();
    await userEvent.type(
      screen.getByRole("textbox", { name: "Your email" }),
      "ada@example.com{Enter}"
    );
    expect(world.mutate).toHaveBeenCalledWith("subscribeByEmail", {
      email: "ada@example.com",
      organizationId: "org_1",
    });
  });

  it("promises no email on a plan that sends none", async () => {
    world.canEmail = false;
    await open();
    expect(
      screen.getByRole("heading", { name: "Follow new releases" })
    ).toBeInTheDocument();
    expect(screen.queryByRole("textbox", { name: "Your email" })).toBeNull();
    expect(
      screen.getByRole("button", { name: "Copy the feed's address" })
    ).toBeInTheDocument();
  });

  it("offers nothing where neither an email nor a feed would arrive", () => {
    world.canEmail = false;
    render(<ReleaseUpdates label="Subscribe" portal={portal(false)} />);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("lets somebody with an account leave again", async () => {
    world.viewer = { kind: "person", person: { email: "maya@acme.example" } };
    world.isSubscribed = true;
    render(<ReleaseUpdates label="Subscribe" portal={portal()} />);
    await userEvent.click(screen.getByRole("button", { name: "Subscribed" }));
    await userEvent.click(
      screen.getByRole("button", { name: "Stop these emails" })
    );
    expect(world.mutate).toHaveBeenCalledWith("unsubscribe", {
      organizationId: "org_1",
    });
  });
});
