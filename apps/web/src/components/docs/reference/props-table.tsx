import { Text } from "@ctrl-ui/react/ui/typography";
import type {
  ReferenceColumn,
  ReferenceRow,
} from "@/components/docs/reference/reference-table";
import { ReferenceTable } from "@/components/docs/reference/reference-table";

export interface PropDefinition {
  default?: string;
  description: string;
  name: string;
  required?: boolean;
  type: string;
}

interface PropsTableProps {
  /** What the first column names, e.g. "Attribute". */
  nameLabel?: string;
  props: readonly PropDefinition[];
}

function PropName({ name, required }: PropDefinition) {
  return (
    <span className="flex flex-col gap-0.5">
      <span>{name}</span>
      {required ? (
        <Text size="caption" tone="muted">
          Required
        </Text>
      ) : null}
    </span>
  );
}

function PropDefault({ value }: { value: string | undefined }) {
  if (value !== undefined && value !== "—") {
    return value;
  }
  return (
    <>
      <span aria-hidden="true">—</span>
      <span className="sr-only">None</span>
    </>
  );
}

const toColumns = (
  nameLabel: string,
  hasDefaults: boolean
): readonly ReferenceColumn[] => [
  { kind: "name", label: nameLabel },
  { kind: "code", label: "Type" },
  ...(hasDefaults ? [{ kind: "code", label: "Default" } as const] : []),
  { kind: "text", label: "What it does" },
];

const toRow = (prop: PropDefinition, hasDefaults: boolean): ReferenceRow => ({
  cells: [
    <PropName key="name" {...prop} />,
    prop.type,
    ...(hasDefaults
      ? [<PropDefault key="default" value={prop.default} />]
      : []),
    prop.description,
  ],
  key: prop.name,
});

export function PropsTable({ nameLabel = "Prop", props }: PropsTableProps) {
  const hasDefaults = props.some((prop) => prop.default !== undefined);
  return (
    <ReferenceTable
      columns={toColumns(nameLabel, hasDefaults)}
      rows={props.map((prop) => toRow(prop, hasDefaults))}
    />
  );
}
