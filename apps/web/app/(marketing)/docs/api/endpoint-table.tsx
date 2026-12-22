import { ReferenceTable } from "@/components/docs/reference/reference-table";
import type { EndpointEntry } from "./public-endpoints";

const COLUMNS = [
  { kind: "name", label: "Method and path" },
  { kind: "text", label: "What it takes and returns" },
] as const;

export function EndpointTable({
  entries,
}: {
  entries: readonly EndpointEntry[];
}) {
  return (
    <ReferenceTable
      columns={COLUMNS}
      rows={entries.map(([endpoint, description]) => ({
        cells: [endpoint, description],
        key: endpoint,
      }))}
    />
  );
}
