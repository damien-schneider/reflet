import {
  Body,
  Container,
  Head,
  Html,
  Img,
  Link,
  Preview,
  Section,
  Text,
} from "react-email";
import { baseStyles, colors, fonts } from "./styles";

const LOGO_SIZE = 40;

const styles = {
  logo: {
    borderRadius: "10px",
    display: "block",
    margin: "0 auto 10px",
    objectFit: "contain" as const,
  },
  organizationName: {
    color: colors.foreground,
    fontFamily: fonts.sans,
    fontSize: "16px",
    fontWeight: "600" as const,
    margin: 0,
  },
} as const;

/** The workspace an email comes from, as its customers know it. */
export interface CustomerBrandProps {
  hideBranding?: boolean;
  organizationLogo?: string;
  organizationName?: string;
}

interface CustomerLayoutProps extends CustomerBrandProps {
  children: React.ReactNode;
  organizationName: string;
  preview: string;
  /** Why this person gets the email. */
  reason?: string;
  unsubscribeUrl?: string;
}

function CustomerFooter({
  hideBranding,
  reason,
  unsubscribeUrl,
}: Pick<CustomerLayoutProps, "hideBranding" | "reason" | "unsubscribeUrl">) {
  if (hideBranding && !(reason || unsubscribeUrl)) {
    return null;
  }
  return (
    <Section style={baseStyles.footer}>
      {reason ? <Text style={baseStyles.footerText}>{reason}</Text> : null}
      {unsubscribeUrl ? (
        <Text style={baseStyles.footerText}>
          <Link href={unsubscribeUrl} style={baseStyles.footerLink}>
            Unsubscribe
          </Link>
        </Text>
      ) : null}
      {hideBranding ? null : (
        <Text style={baseStyles.footerText}>
          Sent with{" "}
          <Link href="https://www.reflet.app" style={baseStyles.footerLink}>
            Reflet
          </Link>
        </Text>
      )}
    </Section>
  );
}

/** For emails a workspace sends to its own customers: its name first, not Reflet’s. */
export function CustomerLayout({
  children,
  hideBranding = false,
  organizationLogo,
  organizationName,
  preview,
  reason,
  unsubscribeUrl,
}: CustomerLayoutProps) {
  return (
    <Html lang="en">
      <Head />
      <Preview>{preview}</Preview>
      <Body style={baseStyles.body}>
        <Container style={baseStyles.container}>
          <Section style={baseStyles.header}>
            {organizationLogo ? (
              <Img
                alt=""
                height={LOGO_SIZE}
                src={organizationLogo}
                style={styles.logo}
                width={LOGO_SIZE}
              />
            ) : null}
            <Text style={styles.organizationName}>{organizationName}</Text>
          </Section>
          <Section style={baseStyles.content}>{children}</Section>
          <CustomerFooter
            hideBranding={hideBranding}
            reason={reason}
            unsubscribeUrl={unsubscribeUrl}
          />
        </Container>
      </Body>
    </Html>
  );
}
