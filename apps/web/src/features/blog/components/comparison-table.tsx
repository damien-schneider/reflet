import { cn } from "@ctrl-ui/react/lib/cn";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@ctrl-ui/react/ui/table";
import { Text } from "@ctrl-ui/react/ui/typography";
import { Check, Minus, X } from "@phosphor-icons/react/dist/ssr";
import type {
  CompetitorAnswers,
  FeatureAnswer,
} from "@/features/blog/lib/reflet-features";
import { comparedFeatures } from "@/features/blog/lib/reflet-features";

const MARKS = {
  no: { icon: X, ink: "text-muted-foreground", label: "No" },
  partial: { icon: Minus, ink: "text-warning-text", label: "Partly" },
  yes: { icon: Check, ink: "text-success-text", label: "Yes" },
} as const satisfies Record<Exclude<FeatureAnswer, "unstated">, object>;

function AnswerCell({
  answer,
  note,
}: {
  answer: FeatureAnswer;
  note?: string;
}) {
  if (answer === "unstated") {
    return (
      <TableCell className="align-top whitespace-normal">
        <Text className="flex min-h-5 items-center" size="caption" tone="muted">
          Not on its site
        </Text>
      </TableCell>
    );
  }
  const { icon: Icon, ink, label } = MARKS[answer];
  return (
    <TableCell className="align-top whitespace-normal">
      <span className="flex flex-col gap-0.5">
        <span className={cn("flex min-h-5 items-center", ink)}>
          <Icon aria-hidden="true" size={18} weight="bold" />
          <span className="sr-only">{label}</span>
        </span>
        {note ? (
          <Text size="caption" tone="muted">
            {note}
          </Text>
        ) : null}
      </span>
    </TableCell>
  );
}

/** The head of a table that sets Reflet next to one other product. */
export function VersusHead({
  answerWidth,
  competitorName,
  subject,
}: {
  /** The width of the two columns that hold the answers. */
  answerWidth: string;
  competitorName: string;
  subject: string;
}) {
  return (
    <TableHeader>
      <TableRow>
        {[subject, "Reflet", competitorName].map((label, index) => (
          <TableHead
            className={index === 0 ? "w-auto" : answerWidth}
            key={label}
          >
            <Text size="caption" tone="muted" weight="medium">
              {label}
            </Text>
          </TableHead>
        ))}
      </TableRow>
    </TableHeader>
  );
}

interface ComparisonTableProps {
  /** How the other product answers, by feature. */
  competitor: CompetitorAnswers;
  competitorName: string;
}

export function ComparisonTable({
  competitor,
  competitorName,
}: ComparisonTableProps) {
  return (
    <div className="-mx-3.5 my-8 overflow-x-auto">
      <Table>
        <VersusHead
          answerWidth="w-28 min-w-24"
          competitorName={competitorName}
          subject="Feature"
        />
        <TableBody>
          {comparedFeatures(competitor).map(
            ({ competitor: answer, description, id, name, note, reflet }) => (
              <TableRow key={id}>
                <TableCell className="align-top whitespace-normal">
                  <span className="flex flex-col gap-0.5">
                    <Text size="label" weight="medium">
                      {name}
                    </Text>
                    <Text className="text-pretty" size="caption" tone="muted">
                      {description}
                    </Text>
                  </span>
                </TableCell>
                <AnswerCell answer={reflet} note={note} />
                <AnswerCell answer={answer} />
              </TableRow>
            )
          )}
        </TableBody>
      </Table>
    </div>
  );
}
