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
import { INLINE_CODE } from "@/components/docs/prose/docs-prose";
import { RichText } from "@/components/docs/prose/rich-text";

type ColumnKind = "code" | "name" | "text";

export interface ReferenceColumn {
  kind: ColumnKind;
  label: string;
}

export interface ReferenceRow {
  cells: readonly ReactNode[];
  key: string;
}

interface ReferenceTableProps {
  columns: readonly ReferenceColumn[];
  rows: readonly ReferenceRow[];
}

function ReferenceCell({
  children,
  kind,
}: {
  children: ReactNode;
  kind: ColumnKind;
}) {
  if (kind === "text") {
    return (
      <TableCell
        className={`min-w-60 align-top whitespace-normal ${INLINE_CODE}`}
      >
        <div className="text-prose">
          <Text as="div" size="label">
            {typeof children === "string" ? (
              <RichText text={children} />
            ) : (
              children
            )}
          </Text>
        </div>
      </TableCell>
    );
  }
  return (
    <TableCell className="max-w-72 align-top whitespace-normal">
      <Text
        as="code"
        className="wrap-break-word"
        mono
        size="label"
        tone={kind === "name" ? "foreground" : "muted"}
      >
        {children}
      </Text>
    </TableCell>
  );
}

/** Names on the left, what they mean on the right. Scrolls inside itself. */
export function ReferenceTable({ columns, rows }: ReferenceTableProps) {
  return (
    <div className="-mx-3.5 min-w-0 overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow>
            {columns.map(({ label }) => (
              <TableHead key={label}>
                <Text size="caption" tone="muted" weight="medium">
                  {label}
                </Text>
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map(({ cells, key }) => (
            <TableRow key={key}>
              {columns.map(({ kind, label }, index) => (
                <ReferenceCell key={label} kind={kind}>
                  {cells[index]}
                </ReferenceCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
