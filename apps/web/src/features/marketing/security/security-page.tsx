import { Text } from "@ctrl-ui/react/ui/typography";
import { GroupCard } from "@/features/marketing/page/group-card";
import { GroupItem } from "@/features/marketing/page/group-item";
import { PageHead } from "@/features/marketing/page/page-head";
import { PageLink } from "@/features/marketing/page/page-link";
import {
  SECURITY_CONTACT,
  SECURITY_GROUPS,
} from "@/features/marketing/security/security-data";

function ReportVulnerability() {
  return (
    <div className="flex flex-col items-start lg:items-end" id="contact">
      <PageLink href={`mailto:${SECURITY_CONTACT}`} label={SECURITY_CONTACT} />
      <Text size="label" tone="muted">
        For a vulnerability or a security review
      </Text>
    </div>
  );
}

export function SecurityPage() {
  return (
    <>
      <PageHead
        aside={<ReportVulnerability />}
        kicker="Security"
        lead="Feedback often holds what your customers would only tell you. This is where it lives, who can read it, and how to check for yourself."
        title={["How we protect", "what they tell you."]}
      />
      {SECURITY_GROUPS.map(({ description, id, items, title }) => (
        <GroupCard description={description} id={id} key={id} title={title}>
          {items.map((item) => (
            <GroupItem copy={item} key={item.id} />
          ))}
        </GroupCard>
      ))}
    </>
  );
}
