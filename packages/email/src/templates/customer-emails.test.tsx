import { render } from "@react-email/render";
import { describe, expect, it } from "vitest";
import { ChangelogNotificationEmail } from "./changelog-notification-email";
import { FeedbackShippedEmail } from "./feedback-shipped-email";
import { StatusIncidentEmail } from "./status-incident-email";
import { StatusMaintenanceEmail } from "./status-maintenance-email";
import { SubscriptionConfirmationEmail } from "./subscription-confirmation-email";

const brand = {
  organizationLogo: "https://files.example.com/acme.png",
  organizationName: "Acme",
};

const REFLET_LINK = "https://www.reflet.app";

describe.each([
  ["changelog", ChangelogNotificationEmail],
  ["shipped request", FeedbackShippedEmail],
  ["incident", StatusIncidentEmail],
  ["maintenance", StatusMaintenanceEmail],
  ["subscription confirmation", SubscriptionConfirmationEmail],
])("the %s email", (_name, Email) => {
  it("comes from the workspace, with a small Reflet mention", async () => {
    const html = await render(<Email {...brand} />);

    expect(html).toContain(brand.organizationLogo);
    expect(html).toContain("Acme");
    expect(html.split(REFLET_LINK)).toHaveLength(2);
    expect(html).not.toContain("support@reflet.app");
  });

  it("does not name Reflet when the workspace hides its branding", async () => {
    const text = await render(<Email {...brand} hideBranding />, {
      plainText: true,
    });

    expect(text).not.toContain("Reflet");
  });
});

describe("the shipped request email", () => {
  const requests = Array.from({ length: 12 }, (_, index) => ({
    title: `Request ${index + 1}`,
    url: index === 0 ? null : `https://acme.example/feedback/${index + 1}`,
  }));

  it("lists what this person asked for and links only what they can open", async () => {
    const html = await render(
      <FeedbackShippedEmail {...brand} requests={requests.slice(0, 2)} />
    );

    expect(html).toContain("Request 1");
    expect(html).toContain('href="https://acme.example/feedback/2"');
    expect(html).not.toContain("feedback/1");
  });

  it("counts the requests it has no room to list", async () => {
    const text = await render(
      <FeedbackShippedEmail {...brand} requests={requests} />,
      { plainText: true }
    );

    expect(text).toContain("Request 10");
    expect(text).not.toContain("Request 11 ");
    expect(text).toMatch(/and\s+2\s+more/);
  });
});
