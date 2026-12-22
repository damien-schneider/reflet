import { render } from "@react-email/render";
import { describe, expect, it } from "vitest";
import { SUPPORT_REPLY_MARKER } from "../layout/reply-marker";
import { SupportContactConfirmationEmail } from "../templates/support/support-contact-confirmation-email";
import { SupportReplyEmail } from "../templates/support/support-reply-email";
import { SupportReplyNoticeEmail } from "../templates/support/support-reply-notice-email";

describe("the support reply email", () => {
  it("opens with the marker that inbound email looks for", async () => {
    for (const email of [SupportReplyEmail({}), SupportReplyNoticeEmail({})]) {
      const text = await render(email, { plainText: true });
      const marker = text.indexOf("##- Reply above this line -##");

      expect(SUPPORT_REPLY_MARKER).toBe("##- Reply above this line -##");
      expect(marker).toBeGreaterThanOrEqual(0);
      expect(text.indexOf("conversation")).toBeGreaterThan(marker);
    }
  });

  it("keeps every paragraph, even two identical ones", async () => {
    const text = await render(
      <SupportReplyEmail authorName="Maya" body={"Yes.\n\nYes.\n\nDone."} />,
      { plainText: true }
    );

    expect(text.match(/Yes\./g)?.length).toBeGreaterThanOrEqual(2);
    expect(text).toContain("— Maya, Acme");
  });

  it("does not ask for a reply where nobody reads it", async () => {
    const text = await render(<SupportContactConfirmationEmail />, {
      plainText: true,
    });

    expect(text).not.toContain(SUPPORT_REPLY_MARKER);
  });
});
