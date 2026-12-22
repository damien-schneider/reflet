import type { ReactNode } from "react";
import { Button, Heading, Link, Section, Text } from "react-email";
import { styles } from "./styles";

interface TextProps {
  children: ReactNode;
}

export function EmailHeading({ children }: TextProps) {
  return (
    <Heading className="rf-title" style={styles.heading}>
      {children}
    </Heading>
  );
}

export function EmailSubheading({ children }: TextProps) {
  return (
    <Heading as="h2" className="rf-title" style={styles.subheading}>
      {children}
    </Heading>
  );
}

export function EmailText({ children }: TextProps) {
  return (
    <Text className="rf-text" style={styles.paragraph}>
      {children}
    </Text>
  );
}

export function EmailStrong({ children }: TextProps) {
  return (
    <strong className="rf-title" style={styles.strong}>
      {children}
    </strong>
  );
}

/** What a person wrote, told apart from what we say around it. */
export function EmailQuote({ children }: TextProps) {
  return (
    <Section className="rf-line" style={styles.quote}>
      <Text className="rf-text" style={{ ...styles.paragraph, margin: 0 }}>
        {children}
      </Text>
    </Section>
  );
}

/** Small print under the action: what expires, what happens if they ignore it. */
export function EmailNote({ children }: TextProps) {
  return (
    <Text className="rf-muted" style={styles.note}>
      {children}
    </Text>
  );
}

interface EmailLinkProps extends TextProps {
  href: string;
}

export function EmailLink({ children, href }: EmailLinkProps) {
  return (
    <Link className="rf-title" href={href} style={styles.inlineLink}>
      {children}
    </Link>
  );
}

/** The one thing to do in this email. */
export function EmailAction({ children, href }: EmailLinkProps) {
  return (
    <Section style={styles.buttonRow}>
      <Button className="rf-button" href={href} style={styles.button}>
        {children}
      </Button>
    </Section>
  );
}

/** For links that carry a token: a blocked button must not lock anyone out. */
export function EmailFallbackLink({ href }: { href: string }) {
  return (
    <Text className="rf-muted" style={styles.note}>
      If the button doesn’t work, copy and paste this link into your browser:
      <br />
      <Link className="rf-muted" href={href} style={styles.fallbackLink}>
        {href}
      </Link>
    </Text>
  );
}
