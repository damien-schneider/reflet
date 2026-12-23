import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@ctrl-ui/react/ui/field";
import { Text } from "@ctrl-ui/react/ui/typography";

/** After the label of a field, so nobody has to guess what they can skip. */
export function OptionalMark() {
  return (
    <Text as="span" size="label" tone="muted">
      , optional
    </Text>
  );
}

interface FormFieldProps {
  /** One Input, Textarea or other control. */
  children: React.ReactNode;
  disabled?: boolean;
  hint?: React.ReactNode;
  isOptional?: boolean;
  label: string;
  /** The form says what is wrong under this name. */
  name: string;
}

/** A field with its label, its hint and what the form finds wrong with it. */
export function FormField({
  children,
  disabled,
  hint,
  isOptional = false,
  label,
  name,
}: FormFieldProps) {
  return (
    <Field disabled={disabled} name={name}>
      <FieldLabel>
        <span>
          {label}
          {isOptional ? <OptionalMark /> : null}
        </span>
      </FieldLabel>
      {children}
      {hint ? <FieldDescription>{hint}</FieldDescription> : null}
      <FieldError />
    </Field>
  );
}
