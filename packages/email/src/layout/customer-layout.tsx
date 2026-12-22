import type { ReactNode } from "react";
import { Link, Text } from "react-email";
import { EmailShell } from "./shell";
import { styles } from "./styles";

/** The workspace an email comes from, as its customers know it. */
export interface CustomerBrandProps {
  hideBranding?: boolean;
  organizationLogo?: string;
  organizationName?: string;
}

interface CustomerLayoutProps extends CustomerBrandProps {
  children: ReactNode;
  organizationName: string;
  preview: string;
  /** Why this person gets the email. */
  reason?: string;
  /** Support threads continue by email: what is typed above the marker is the reply. */
  showReplyMarker?: boolean;
  unsubscribeUrl?: string;
}

function CustomerFooter({
  hideBranding,
  reason,
  unsubscribeUrl,
}: Pick<CustomerLayoutProps, "hideBranding" | "reason" | "unsubscribeUrl">) {
  return (
    <>
      {reason ? (
        <Text className="rf-muted" style={styles.footerText}>
          {reason}
        </Text>
      ) : null}
      {unsubscribeUrl ? (
        <Text className="rf-muted" style={styles.footerText}>
          <Link
            className="rf-muted"
            href={unsubscribeUrl}
            style={styles.footerLink}
          >
            Unsubscribe
          </Link>
        </Text>
      ) : null}
      {hideBranding ? null : (
        <Text className="rf-muted" style={styles.footerText}>
          Sent with{" "}
          <Link
            className="rf-muted"
            href="https://www.reflet.app"
            style={styles.footerLink}
          >
            Reflet
          </Link>
        </Text>
      )}
    </>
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
  showReplyMarker,
  unsubscribeUrl,
}: CustomerLayoutProps) {
  return (
    <EmailShell
      footer={
        <CustomerFooter
          hideBranding={hideBranding}
          reason={reason}
          unsubscribeUrl={unsubscribeUrl}
        />
      }
      preview={preview}
      sender={{ logo: organizationLogo, name: organizationName }}
      showReplyMarker={showReplyMarker}
    >
      {children}
    </EmailShell>
  );
}
