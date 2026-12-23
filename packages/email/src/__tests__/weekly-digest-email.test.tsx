import { render } from "@react-email/render";
import { expect, test } from "vitest";
import { WeeklyDigestEmail } from "../templates/team/weekly-digest-email";

test("every request in the digest opens from its title", async () => {
  const html = await render(
    <WeeklyDigestEmail
      statusChanges={[
        {
          from: "Backlog",
          title: "Export freezes",
          to: "Planned",
          url: "https://reflet.app/dashboard/acme/feedback/moved",
        },
      ]}
      topFeedback={[
        {
          status: "open",
          title: "Dark mode",
          url: "https://reflet.app/dashboard/acme/feedback/popular",
          voteCount: 9,
        },
      ]}
    />
  );

  for (const [id, title] of [
    ["popular", "Dark mode"],
    ["moved", "Export freezes"],
  ]) {
    expect(html).toMatch(
      new RegExp(`href="[^"]*/dashboard/acme/feedback/${id}"[^>]*>${title}<`)
    );
  }
});
