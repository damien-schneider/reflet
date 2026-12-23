import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@ctrl-ui/react/ui/table";
import { Text } from "@ctrl-ui/react/ui/typography";
import type { ReactNode } from "react";
import { CopyButton } from "@/components/copy-button";

export interface DnsRecord {
  name: string;
  priority?: number;
  status?: ReactNode;
  type: string;
  value: string;
}

/** On a phone a record is a block: its type, then name and value under each other. */
const RECORD_CLASS = "max-sm:grid max-sm:grid-cols-[4rem_minmax(0,1fr)]";
const TYPE_CLASS = "max-sm:row-span-4";
const DETAIL_CLASS = "max-sm:col-start-2 max-sm:min-w-0";

/** A key can be 400 characters long. The button copies all of it. */
function CopyableValue({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex min-w-0 items-center gap-1">
      <Text
        as="code"
        className="min-w-0 truncate sm:max-w-72"
        mono
        size="label"
        title={value}
      >
        {value}
      </Text>
      <CopyButton label={`Copy ${label} ${value}`} size="xs" value={value} />
    </div>
  );
}

export function DnsRecordsTable({ records }: { records: DnsRecord[] }) {
  const hasPriority = records.some((record) => record.priority !== undefined);
  const hasStatus = records.some((record) => record.status !== undefined);

  return (
    <Table className="max-sm:block">
      <TableHeader className="max-sm:sr-only">
        <TableRow>
          <TableHead>Type</TableHead>
          <TableHead>Name</TableHead>
          <TableHead>Value</TableHead>
          {hasPriority ? <TableHead>Priority</TableHead> : null}
          {hasStatus ? <TableHead>Status</TableHead> : null}
        </TableRow>
      </TableHeader>
      <TableBody className="max-sm:block">
        {records.map((record) => (
          <TableRow
            className={RECORD_CLASS}
            key={`${record.type}:${record.name}:${record.value}`}
          >
            <TableCell className={TYPE_CLASS}>
              <Text mono>{record.type}</Text>
            </TableCell>
            <TableCell className={DETAIL_CLASS}>
              <CopyableValue label="name" value={record.name} />
            </TableCell>
            <TableCell className={DETAIL_CLASS}>
              <CopyableValue label="value" value={record.value} />
            </TableCell>
            {hasPriority ? (
              <TableCell className={DETAIL_CLASS}>
                <Text mono>{record.priority}</Text>
              </TableCell>
            ) : null}
            {hasStatus ? (
              <TableCell className={DETAIL_CLASS}>{record.status}</TableCell>
            ) : null}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
