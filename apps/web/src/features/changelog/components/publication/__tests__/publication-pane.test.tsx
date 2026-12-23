import { Input } from "@ctrl-ui/react/ui/input";
import { Toaster } from "@ctrl-ui/react/ui/toast";
import { api } from "@reflet/backend/convex/_generated/api";
import type { Doc } from "@reflet/backend/convex/_generated/dataModel";
import type { MemberOrganization } from "@reflet/backend/convex/organizations/queries";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { PublicationPane } from "@/features/changelog/components/publication/publication-pane";
import { useReleaseEditing } from "@/features/changelog/hooks/editor/use-release-editing";
import { toId } from "@/lib/convex-helpers";
import {
  answer,
  answerLater,
  refuse,
  resetConvex,
  sentTo,
} from "@/testing/fake-convex";
import { pretendLayout } from "@/testing/fake-layout";
import { visit } from "@/testing/fake-navigation";

vi.mock("convex/react", () => import("@/testing/fake-convex"));
vi.mock("next/navigation", () => import("@/testing/fake-navigation"));
vi.mock("@/lib/auth-client", () => import("@/testing/fake-auth-client"));

const DAY_MS = 86_400_000;
const { get } = api.changelog.queries;
const { create } = api.changelog.mutations;
const { cancelScheduledPublish, chooseAnnouncement, schedulePublish } =
  api.changelog.scheduling;

const ORG: MemberOrganization = {
  _creationTime: 0,
  _id: toId("organizations", "org"),
  isPublic: true,
  name: "Acme",
  role: "owner",
  slug: "acme",
  subscriptionTier: "pro",
};

const release = (fields: Partial<Doc<"releases">> = {}): Doc<"releases"> => ({
  _creationTime: 0,
  _id: toId("releases", "release"),
  createdAt: 0,
  description: "Search is faster.",
  organizationId: ORG._id,
  title: "Faster search",
  updatedAt: 5,
  ...fields,
});

const stage = (name: string): Doc<"organizationStatuses"> => ({
  _creationTime: 0,
  _id: toId("organizationStatuses", name),
  color: "green",
  createdAt: 0,
  name,
  order: 0,
  organizationId: ORG._id,
  semanticStatus: "completed",
  updatedAt: 0,
});

function Pane({ initialRelease }: { initialRelease?: Doc<"releases"> }) {
  const editing = useReleaseEditing({
    initialRelease,
    onTitleMissing: vi.fn(),
    org: ORG,
  });
  const { saveState, setTitle, text } = editing.text;
  return (
    <>
      <Input
        aria-label="Title"
        onChange={(event) => setTitle(event.target.value)}
        value={text.title}
      />
      <p>{saveState.status}</p>
      <PublicationPane editing={editing} title="Publish" />
    </>
  );
}

/** The pane of a release that the server then says something new about. */
const openPane = (fields: Partial<Doc<"releases">> = {}) => {
  answer(get, release(fields));
  render(<Pane initialRelease={release(fields)} />);
};

const button = (name: string) => screen.getByRole("button", { name });

const focused = () =>
  document.activeElement instanceof HTMLElement ? document.activeElement : null;

beforeAll(pretendLayout);
beforeEach(() => {
  resetConvex();
  visit("/dashboard/acme/changelog/release/edit");
  answer(api.organizations.statuses.list, []);
  answer(api.integrations.github.queries.getConnection, null);
});

describe("the focus after a release changes", () => {
  it("stays on the button while the server works, then moves on", async () => {
    const finish = answerLater(api.changelog.actions.publish);
    openPane();
    await userEvent.click(button("Publish now"));
    expect(button("Publish now")).toHaveAttribute("aria-disabled", "true");
    expect(button("Publish now")).not.toHaveAttribute("disabled");
    expect(button("Publish now")).toHaveFocus();

    answer(get, release({ publishedAt: 1 }));
    await finish(toId("releases", "release"));
    await waitFor(() => expect(button("Take it offline")).toHaveFocus());
  });

  it("is on what sends nothing after it is taken offline", async () => {
    openPane({ publishedAt: 1 });
    await userEvent.click(button("Take it offline"));
    answer(get, release());
    await waitFor(() => expect(button("Pick a day instead")).toHaveFocus());
  });

  it("follows a day that is picked in the dialog", async () => {
    openPane();
    await userEvent.click(button("Pick a day instead"));
    const dialog = await screen.findByRole("dialog");
    await waitFor(() => expect(dialog).toContainElement(focused()));
    answer(get, release({ scheduledPublishAt: Date.now() + DAY_MS }));
    await waitFor(() => expect(button("Cancel the schedule")).toHaveFocus());
  });

  it("follows a schedule that is cancelled", async () => {
    openPane({ scheduledPublishAt: Date.now() + DAY_MS });
    await userEvent.click(button("Cancel the schedule"));
    answer(get, release());
    await waitFor(() => expect(button("Pick a day instead")).toHaveFocus());
  });

  it("follows a schedule that goes out early", async () => {
    openPane({ scheduledPublishAt: Date.now() + DAY_MS });
    await userEvent.click(button("Publish now instead"));
    answer(get, release({ publishedAt: 1 }));
    await waitFor(() => expect(button("Take it offline")).toHaveFocus());
  });

  it("follows an undo while the emails still wait", async () => {
    openPane({ announcesAt: Date.now() + 60_000, publishedAt: 1 });
    await userEvent.click(button("Undo"));
    answer(get, release());
    await waitFor(() => expect(button("Pick a day instead")).toHaveFocus());
  });
});

describe("who hears about a release", () => {
  const everybody = {
    emailSubscribers: true,
    moveRequestsTo: null,
    notifyVoters: true,
    pushToGithub: false,
  };
  const emails = () =>
    screen.getByRole("switch", { name: "Email 218 changelog subscribers" });

  /** The pane beside a server that keeps what it is sent, as the real one. */
  const openStoredPane = (fields: Partial<Doc<"releases">>) => {
    let stored = release(fields);
    const keep = (next: Partial<Doc<"releases">>) => {
      stored = { ...stored, ...next };
      answer(get, stored);
    };
    answer(api.changelog.announcements.queries.getAudience, {
      byReason: { author: 0, follower: 0, voter: 0 },
      inBoth: 0,
      isPartial: false,
      linkedRequestCount: 0,
      notifiedAt: null,
      requesters: 0,
      requestersBlockedBy: "no_requests",
      subscribers: 218,
      subscribersBlockedBy: null,
      total: 218,
      unreachable: { noVerifiedEmail: 0, turnedOff: 0 },
    });
    answer(chooseAnnouncement, ({ announcement }) => {
      keep({ announcement });
      return null;
    });
    answer(cancelScheduledPublish, ({ id }) => {
      keep({ scheduledPublishAt: undefined });
      return id;
    });
    answer(schedulePublish, ({ announcement, id, scheduledPublishAt }) => {
      keep({ scheduledPublishAt, ...(announcement ? { announcement } : {}) });
      return id;
    });
    answer(get, stored);
    render(
      <>
        <Pane initialRelease={stored} />
        <Toaster />
      </>
    );
    return () => stored;
  };

  it("stays the way somebody left it when a cancelled day comes back", async () => {
    const day = Date.now() + DAY_MS;
    const stored = openStoredPane({
      announcement: everybody,
      scheduledPublishAt: day,
    });
    await userEvent.click(button("Cancel the schedule"));
    await userEvent.click(emails());
    await userEvent.click(await screen.findByRole("button", { name: "Undo" }));

    await waitFor(() => expect(stored().scheduledPublishAt).toBe(day));
    expect(stored().announcement?.emailSubscribers).toBe(false);
    expect(emails()).not.toBeChecked();
    expect(screen.getByText("Nobody gets an email.")).toBeVisible();
  });

  it("stays the way somebody left it when a move is undone", async () => {
    const day = Date.now() + 3 * DAY_MS;
    const stored = openStoredPane({
      announcement: everybody,
      scheduledPublishAt: day,
    });
    await userEvent.click(screen.getByRole("button", { name: /^Publishes:/ }));
    await userEvent.click(
      await screen.findByRole("menuitem", { name: /^Tomorrow/ })
    );
    await waitFor(() => expect(stored().scheduledPublishAt).not.toBe(day));
    await userEvent.click(emails());
    await userEvent.click(await screen.findByRole("button", { name: "Undo" }));

    await waitFor(() => expect(stored().scheduledPublishAt).toBe(day));
    expect(stored().announcement?.emailSubscribers).toBe(false);
    expect(emails()).not.toBeChecked();
  });

  it("is kept for a draft too, and goes along when it gets a day", async () => {
    const stored = openStoredPane({});
    await userEvent.click(emails());
    expect(sentTo(chooseAnnouncement)).toEqual([
      {
        announcement: { ...everybody, emailSubscribers: false },
        id: stored()._id,
      },
    ]);
    expect(emails()).not.toBeChecked();
  });

  describe("before there is a release", () => {
    const nobody = { ...everybody, emailSubscribers: false };
    const { _id: id } = release();

    const openNewPane = () => {
      answer(api.changelog.subscriptions.getAnnouncementAudience, {
        emailsEnabled: true,
        isPartial: false,
        subscriberCount: 218,
      });
      answer(create, id);
      render(<Pane />);
    };
    const writeTitle = () =>
      userEvent.type(screen.getByLabelText("Title"), "Faster search");

    it("goes along with the first save", async () => {
      openNewPane();
      await userEvent.click(emails());
      await writeTitle();

      await waitFor(() =>
        expect(sentTo(create)).toEqual([
          expect.objectContaining({ announcement: nobody }),
        ])
      );
      expect(emails()).not.toBeChecked();
    });

    it("leaves it to the workspace when nobody chose", async () => {
      openNewPane();
      await writeTitle();

      await waitFor(() => expect(sentTo(create)).toHaveLength(1));
      expect(sentTo(create)[0]?.announcement).toBeUndefined();
      expect(sentTo(chooseAnnouncement)).toEqual([]);
    });

    it("never asks for a stage that a teammate deleted", async () => {
      const stages = api.organizations.statuses.list;
      answer(stages, [stage("shipped"), stage("done")]);
      openNewPane();
      await userEvent.click(emails());
      answer(stages, [stage("done")]);
      await writeTitle();

      await waitFor(() =>
        expect(sentTo(create)).toEqual([
          expect.objectContaining({
            announcement: {
              ...nobody,
              moveRequestsTo: toId("organizationStatuses", "done"),
            },
          }),
        ])
      );
    });

    it("follows the first save when it is made meanwhile", async () => {
      openNewPane();
      const finish = answerLater(create);
      await writeTitle();
      await waitFor(() => expect(sentTo(create)).toHaveLength(1));
      await userEvent.click(emails());
      expect(emails()).not.toBeChecked();
      expect(sentTo(chooseAnnouncement)).toEqual([]);

      await finish(id);
      await waitFor(() =>
        expect(sentTo(chooseAnnouncement)).toEqual([
          { announcement: nobody, id },
        ])
      );
      expect(emails()).not.toBeChecked();
    });

    it("waits for the next save when the first one fails", async () => {
      openNewPane();
      refuse(create);
      await userEvent.click(emails());
      await writeTitle();
      await screen.findByText("failed");
      expect(emails()).not.toBeChecked();

      answer(create, id);
      await writeTitle();
      await waitFor(() =>
        expect(sentTo(create).at(-1)).toMatchObject({ announcement: nobody })
      );
    });
  });

  it("goes back and says so when the choice is not kept", async () => {
    openStoredPane({ announcement: everybody });
    refuse(chooseAnnouncement);
    await userEvent.click(emails());

    expect(
      await screen.findByText("Couldn’t save that choice. Try again.", {
        selector: "h2",
      })
    ).toBeVisible();
    expect(emails()).toBeChecked();
  });
});
