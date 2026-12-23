import {
  MultipleChoiceField,
  SingleChoiceField,
  YesNoField,
} from "@/features/surveys/components/respond/choice-field";
import type { FieldProps } from "@/features/surveys/components/respond/scale-field";
import { ScaleField } from "@/features/surveys/components/respond/scale-field";
import { TextField } from "@/features/surveys/components/respond/text-field";

/** The field that fits the question. A statement asks for nothing. */
export function QuestionField({
  hasFocus,
  ...props
}: FieldProps & {
  /** Put the caret in the field: the person has just come to this question. */
  hasFocus: boolean;
}) {
  switch (props.question.type) {
    case "boolean":
      return <YesNoField {...props} />;
    case "multiple_choice":
      return <MultipleChoiceField {...props} />;
    case "nps":
    case "rating":
      return <ScaleField {...props} />;
    case "single_choice":
      return <SingleChoiceField {...props} />;
    case "text":
      return <TextField {...props} hasFocus={hasFocus} />;
    default:
      return null;
  }
}
