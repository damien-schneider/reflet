import { render } from "@react-email/render";
import { describe, expect, it } from "vitest";
import { ChangelogNotificationEmail } from "../templates/customers/changelog-notification-email";
import { FeedbackShippedEmail } from "../templates/customers/feedback-shipped-email";

const release = {
  organizationName: "Acme",
  releaseDescription: "Search is twice as fast.",
  releaseTitle: "Faster search",
  releaseUrl: "https://reflet.app/acme/changelog#release-1",
  unsubscribeUrl: "https://reflet.app/subscriptions/unsubscribe?token=t",
};

describe("ChangelogNotificationEmail", () => {
  it("does not invent a version for an unversioned release", async () => {
    const html = await render(<ChangelogNotificationEmail {...release} />);

    expect(html).toContain("Faster search");
    expect(html).not.toContain("v1.0.0");
  });

  it("shows the release version when there is one", async () => {
    const html = await render(
      <ChangelogNotificationEmail {...release} releaseVersion="v2.3.0" />
    );

    expect(html).toContain("(v2.3.0)");
  });
});

describe("the shipped request email", () => {
  const requests = Array.from({ length: 12 }, (_, index) => ({
    title: `Request ${index + 1}`,
    url: index === 0 ? null : `https://acme.example/feedback/${index + 1}`,
  }));

  it("lists what this person asked for and links only what they can open", async () => {
    const html = await render(
      <FeedbackShippedEmail
        organizationName="Acme"
        requests={requests.slice(0, 2)}
      />
    );

    expect(html).toContain("Request 1");
    expect(html).toContain('href="https://acme.example/feedback/2"');
    expect(html).not.toContain("feedback/1");
  });

  it("names the release when it may name no request", async () => {
    const html = await render(
      <FeedbackShippedEmail
        organizationName="Acme"
        releaseTitle="Night shift"
        requests={[]}
      />
    );

    expect(html).toContain("What you asked for shipped");
    expect(html).toContain("Shipped: Night shift");
    expect(html).toMatch(/It is(<!-- -->)? part of/);
    expect(html).not.toContain("<ul");
  });

  it("counts the requests it has no room to list", async () => {
    const text = await render(
      <FeedbackShippedEmail organizationName="Acme" requests={requests} />,
      { plainText: true }
    );

    expect(text).toContain("Request 10");
    expect(text).not.toContain("Request 11 ");
    expect(text).toMatch(/and\s+2\s+more/);
  });
});
