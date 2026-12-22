import type { ReactNode } from "react";
import {
  Body,
  Column,
  Container,
  Head,
  Html,
  Img,
  Preview,
  Row,
  Section,
  Text,
} from "react-email";
import { SUPPORT_REPLY_MARKER } from "./reply-marker";
import { DARK_STYLES, styles } from "./styles";

const LOGO_SIZE = 28;

interface SenderProps {
  logo?: string;
  name: string;
}

function Sender({ logo, name }: SenderProps) {
  return (
    <Section style={styles.header}>
      <Row>
        {logo ? (
          <Column style={styles.logoColumn}>
            <Img
              alt=""
              height={LOGO_SIZE}
              src={logo}
              style={styles.logo}
              width={LOGO_SIZE}
            />
          </Column>
        ) : null}
        <Column>
          <Text className="rf-title" style={styles.senderName}>
            {name}
          </Text>
        </Column>
      </Row>
    </Section>
  );
}

interface EmailShellProps {
  children: ReactNode;
  footer: ReactNode;
  /** The line shown next to the subject in the inbox. */
  preview: string;
  sender: SenderProps;
  showReplyMarker?: boolean;
}

/** What every email shares: who it is from, one card, and a quiet footer. */
export function EmailShell({
  children,
  footer,
  preview,
  sender,
  showReplyMarker = false,
}: EmailShellProps) {
  return (
    <Html lang="en">
      <Head>
        <meta content="light dark" name="color-scheme" />
        <meta content="light dark" name="supported-color-schemes" />
        <style>{DARK_STYLES}</style>
      </Head>
      <Preview>{preview}</Preview>
      <Body className="rf-ground" style={styles.body}>
        {showReplyMarker ? (
          <Text className="rf-muted" style={styles.replyMarker}>
            {SUPPORT_REPLY_MARKER}
          </Text>
        ) : null}
        <Container style={styles.container}>
          <Sender {...sender} />
          <Section className="rf-card" style={styles.card}>
            {children}
          </Section>
          <Section style={styles.footer}>{footer}</Section>
        </Container>
      </Body>
    </Html>
  );
}
