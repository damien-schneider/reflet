import { BaseLayout } from "../../layout/base-layout";
import { EmailHeading, EmailText } from "../../layout/content";

interface PlatformAlertEmailProps {
  details: string[];
  title: string;
}

export function PlatformAlertEmail({
  details,
  title,
}: PlatformAlertEmailProps) {
  return (
    <BaseLayout preview={title}>
      <EmailHeading>{title}</EmailHeading>
      {details.map((line) => (
        <EmailText key={line}>{line}</EmailText>
      ))}
    </BaseLayout>
  );
}
