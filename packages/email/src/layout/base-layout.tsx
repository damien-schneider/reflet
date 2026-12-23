import type { ReactNode } from "react";
import { Link, Text } from "react-email";
import { EmailShell } from "./shell";
import { styles } from "./styles";

const REFLET_LOGO_URL = "https://www.reflet.app/logo.png";

interface BaseLayoutProps {
  children: ReactNode;
  /** Where to turn this kind of email off. Account emails have none. */
  manageUrl?: string;
  preview: string;
  /** Why this person gets the email. */
  reason?: string;
}

/** For emails Reflet sends to the people who use it: accounts and teams. */
export function BaseLayout({
  children,
  manageUrl,
  preview,
  reason,
}: BaseLayoutProps) {
  return (
    <EmailShell
      footer={
        <>
          {reason ? (
            <Text className="rf-muted" style={styles.footerText}>
              {reason}
              {manageUrl ? (
                <>
                  {" "}
                  <Link
                    className="rf-muted"
                    href={manageUrl}
                    style={styles.footerLink}
                  >
                    Manage email notifications
                  </Link>
                </>
              ) : null}
            </Text>
          ) : null}
          <Text className="rf-muted" style={styles.footerText}>
            Questions?{" "}
            <Link
              className="rf-muted"
              href="mailto:support@reflet.app"
              style={styles.footerLink}
            >
              Contact us
            </Link>
          </Text>
          <Text className="rf-muted" style={styles.footerText}>
            Reflet · Paris, France
          </Text>
        </>
      }
      preview={preview}
      sender={{ logo: REFLET_LOGO_URL, name: "Reflet" }}
    >
      {children}
    </EmailShell>
  );
}
