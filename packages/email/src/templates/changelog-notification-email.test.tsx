import { render } from "@react-email/render";
import { describe, expect, it } from "vitest";
import { ChangelogNotificationEmail } from "./changelog-notification-email";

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
