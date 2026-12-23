import { describe, expect, it } from "vitest";
import type {
  EmailStats,
  RecentEmail,
} from "@/features/changelog/lib/email-report/email-report";
import {
  hasBounceProblem,
  periodFrom,
  problemsOf,
  releaseNumbers,
  sentReleases,
  statsSentence,
  typeRows,
} from "@/features/changelog/lib/email-report/email-report";
import type { ReleaseRow } from "@/features/changelog/lib/releases/release-copy";
import { toId } from "@/lib/convex-helpers";

const DAY = 86_400_000;
const NOW = new Date(2026, 5, 15).getTime();

const stats = (fields: Partial<EmailStats> = {}): EmailStats => ({
  bounced: 0,
  bounceRate: 0,
  clicked: 0,
  clickRate: 0,
  complained: 0,
  delivered: 200,
  deliveryRate: 1,
  isPartial: false,
  opened: 96,
  openRate: 0.48,
  total: 200,
  ...fields,
});

const release = (fields: Partial<ReleaseRow>): ReleaseRow => ({
  author: null,
  createdAt: 0,
  excerpt: "",
  hasPendingDraft: false,
  id: toId("releases", "rel_1"),
  origin: "written",
  requestCount: 0,
  title: "Faster search",
  updatedAt: 0,
  ...fields,
});

describe("the sentence of the page", () => {
  it("says how many left and how many were opened", () => {
    expect(statsSentence(stats(), "30")).toBe(
      "In the last 30 days, 200 emails went out and 48% were opened."
    );
  });

  it("keeps quiet about openings when none is reported", () => {
    expect(statsSentence(stats({ opened: 0, total: 1 }), "7")).toBe(
      "In the last 7 days, 1 email went out."
    );
  });

  it("does not sound exact when it is not", () => {
    expect(
      statsSentence(stats({ isPartial: true, total: 8000 }), "90")
    ).toContain("8,000+ emails");
  });

  it("warns above 5% only", () => {
    expect(hasBounceProblem(stats({ bounceRate: 0.05 }))).toBe(false);
    expect(hasBounceProblem(stats({ bounceRate: 0.06 }))).toBe(true);
  });
});

describe("the rows", () => {
  it("only lists releases of the period that were sent", () => {
    const rows = [
      release({ publishedAt: NOW - DAY, sentCount: 3 }),
      release({ publishedAt: NOW - DAY }),
      release({ publishedAt: NOW - 40 * DAY, sentCount: 3 }),
    ];
    expect(sentReleases(rows, "30", NOW)).toHaveLength(1);
    expect(sentReleases(rows, "90", NOW)).toHaveLength(2);
  });

  it("shows a dash where nothing is known", () => {
    const report = {
      bounced: 0,
      clicked: 0,
      delivered: 198,
      isPartial: false,
      notifiedAt: 1,
      opened: 0,
      sent: 200,
    };
    expect(releaseNumbers(report)).toEqual({
      arrived: "99%",
      opened: "–",
      sent: "200",
    });
  });

  it("puts the most frequent email first and names what it is", () => {
    const row = { bounced: 0, delivered: 1, opened: 0 };
    expect(
      typeRows([
        { ...row, emailType: "invitation", total: 2 },
        { ...row, bounced: 1, emailType: "feedback_shipped", total: 9 },
      ])
    ).toEqual([
      {
        detail: "9 sent, 1 came back",
        label: "Releases, to the people who asked",
        type: "feedback_shipped",
      },
      {
        detail: "2 sent",
        label: "Invitations to your workspace",
        type: "invitation",
      },
    ]);
  });

  it("only lists emails somebody did not get", () => {
    const email: RecentEmail = {
      _id: toId("emailSendLog", "mail_1"),
      emailType: "invitation",
      bouncedAt: undefined,
      deliveredAt: undefined,
      openedAt: undefined,
      sentAt: NOW,
      status: "delivered",
      subject: "Join us",
      to: "a@example.com",
    };
    const problems = problemsOf([
      email,
      { ...email, status: "bounced", to: "b@example.com" },
    ]);
    expect(problems.map(({ to }) => to)).toEqual(["b@example.com"]);
    expect(problems[0]?.detail).toContain("The address refused it on");
  });
});

describe("periodFrom", () => {
  it("falls back to a month", () => {
    expect(periodFrom("90")).toBe("90");
    expect(periodFrom("5")).toBe("30");
    expect(periodFrom(null)).toBe("30");
  });
});
