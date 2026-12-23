import { Heading, Text } from "@ctrl-ui/react/ui/typography";
import { SectionHead } from "@/components/page/section/section-head";
import { affectedWords } from "@/components/status/incident/incident-format";
import { formatUtcRange } from "@/components/status/uptime/uptime-format";
import { WrittenText } from "@/components/written/written-text";
import type { Maintenance } from "@/features/portal/status/status-words";

/** Work that was announced, so nobody takes it for a fault. */
export function StatusMaintenance({
  maintenances,
  title,
}: {
  maintenances: readonly Maintenance[];
  title: string;
}) {
  if (maintenances.length === 0) {
    return null;
  }
  return (
    <section aria-label={title} className="flex flex-col gap-4">
      <SectionHead title={title} />
      {maintenances.map((maintenance) => (
        <article className="flex flex-col gap-1" key={maintenance._id}>
          <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5">
            <Heading
              className="min-w-0 [overflow-wrap:anywhere]"
              level={3}
              size="heading-4"
              weight="semibold"
            >
              {maintenance.title}
            </Heading>
            <Text as="p" numeric size="label" tone="muted">
              {formatUtcRange(maintenance.startsAt, maintenance.endsAt)}
            </Text>
          </div>
          <Text as="p" size="label" tone="muted">
            {affectedWords(maintenance.affectedMonitors)}
          </Text>
          {maintenance.message ? (
            <WrittenText
              className="mt-1 max-w-prose"
              headingLevel={3}
              keepsLines
              size="body"
              text={maintenance.message}
            />
          ) : null}
        </article>
      ))}
    </section>
  );
}
