import { Text } from "react-email";
import { EmailLink, EmailNote, EmailText } from "../../layout/content";
import type { CustomerBrandProps } from "../../layout/customer-layout";
import { CustomerLayout } from "../../layout/customer-layout";
import { styles } from "../../layout/styles";

const PARAGRAPH_BREAK = /\n\s*\n/;
const PREVIEW_LENGTH = 140;

const bodyParagraphStyle = {
  ...styles.paragraph,
  whiteSpace: "pre-wrap",
} as const;

interface SupportReplyEmailProps extends CustomerBrandProps {
  authorName?: string;
  body?: string;
  threadUrl?: string;
}

/** Two identical paragraphs in a row still need two keys. */
function keyedParagraphs(body: string) {
  const seen = new Map<string, number>();
  return body.split(PARAGRAPH_BREAK).map((text) => {
    const count = seen.get(text) ?? 0;
    seen.set(text, count + 1);
    return { key: `${count}:${text}`, text };
  });
}

/** Reads like a letter from a person, because it is one: no button, no banner. */
export function SupportReplyEmail({
  authorName,
  body = "Thanks for reaching out. We fixed the checkout issue you reported.",
  hideBranding,
  organizationLogo,
  organizationName = "Acme",
  threadUrl = "https://www.reflet.app/acme/support/t/token",
}: SupportReplyEmailProps) {
  return (
    <CustomerLayout
      hideBranding={hideBranding}
      organizationLogo={organizationLogo}
      organizationName={organizationName}
      preview={body.slice(0, PREVIEW_LENGTH)}
      showReplyMarker
    >
      {keyedParagraphs(body).map(({ key, text }) => (
        <Text className="rf-text" key={key} style={bodyParagraphStyle}>
          {text}
        </Text>
      ))}
      <EmailText>
        {authorName
          ? `— ${authorName}, ${organizationName}`
          : `— ${organizationName}`}
      </EmailText>
      <EmailNote>
        Reply to this email or{" "}
        <EmailLink href={threadUrl}>view the conversation</EmailLink>.
      </EmailNote>
    </CustomerLayout>
  );
}

export default SupportReplyEmail;
