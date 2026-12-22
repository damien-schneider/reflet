import { DestructiveConfirmDialog } from "@/components/ui/destructive-confirm-dialog";
import { countWords } from "@/features/surveys/lib/results/numbers";

interface DeleteSurveyDialogProps {
  onConfirm: () => void;
  onOpenChange: (open: boolean) => void;
  open: boolean;
  responseCount: number;
  title: string;
}

const lossOf = (responseCount: number): string => {
  if (responseCount === 0) {
    return "Its questions are deleted. This can’t be undone.";
  }
  const responses =
    responseCount === 1
      ? "its one response"
      : `all ${countWords(responseCount)} responses`;
  return `Its questions and ${responses} are deleted. This can’t be undone.`;
};

export function DeleteSurveyDialog({
  onConfirm,
  onOpenChange,
  open,
  responseCount,
  title,
}: DeleteSurveyDialogProps) {
  return (
    <DestructiveConfirmDialog
      confirmLabel="Delete survey"
      description={lossOf(responseCount)}
      onConfirm={onConfirm}
      onOpenChange={onOpenChange}
      open={open}
      title={`Delete “${title}”?`}
    />
  );
}
