import { Text } from "@ctrl-ui/react/ui/typography";
import { DnsRecordsTable } from "@/components/dns-records-table";
import { StatusLine } from "@/features/support-email/components/status-line";
import { recordStatus } from "@/features/support-email/lib/domain-facts";
import type { SendingDomainRecord } from "@/features/support-email/lib/support-email-types";

/** What to paste at the DNS provider, with what the last check found. */
export function DnsRecords({
  records,
}: {
  records: readonly SendingDomainRecord[];
}) {
  return (
    <div className="flex flex-col gap-3">
      <Text as="p" className="text-pretty" size="label" tone="muted">
        Add these records where you manage your domain. It can take a few hours
        until they show up everywhere. Reflet checks every few minutes.
      </Text>
      <DnsRecordsTable
        records={records.map((record) => {
          const { text, tone } = recordStatus(record);
          return {
            name: record.name,
            priority: record.priority,
            status: <StatusLine tone={tone}>{text}</StatusLine>,
            type: record.type,
            value: record.value,
          };
        })}
      />
    </div>
  );
}
