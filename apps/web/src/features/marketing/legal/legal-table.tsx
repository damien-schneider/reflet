import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@ctrl-ui/react/ui/table";
import { Text } from "@ctrl-ui/react/ui/typography";

interface LegalTableProps {
  columns: readonly [string, string, string];
  /** The first column holds names from the code, like a cookie. */
  hasCodeNames?: boolean;
  rows: readonly (readonly [string, string, string])[];
}

/** Who gets what, or what is stored and for how long. */
export function LegalTable({ columns, hasCodeNames, rows }: LegalTableProps) {
  return (
    <div className="overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow>
            {columns.map((column) => (
              <TableHead key={column}>{column}</TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map(([name, purpose, detail]) => (
            <TableRow key={name}>
              <TableCell>
                <Text mono={hasCodeNames} size="label" weight="medium">
                  {name}
                </Text>
              </TableCell>
              <TableCell className="min-w-44 whitespace-normal">
                {purpose}
              </TableCell>
              <TableCell className="min-w-56 whitespace-normal">
                {detail}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
