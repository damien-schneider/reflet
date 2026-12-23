import { Text } from "@ctrl-ui/react/ui/typography";

/** Why a form was not taken, under its fields. Read out at once. */
export function FormRefusal({
  children,
  id,
}: {
  children: string | null;
  /** For the field that names it in `aria-describedby`. */
  id?: string;
}) {
  return children ? (
    <Text
      as="p"
      className="text-pretty"
      id={id}
      role="alert"
      size="label"
      tone="danger"
    >
      {children}
    </Text>
  ) : null;
}
