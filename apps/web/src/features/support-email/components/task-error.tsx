import { Text } from "@ctrl-ui/react/ui/typography";

/** Why the button above did not do it. */
export function TaskError({ children }: { children: string | null }) {
  return children ? (
    <Text as="p" role="alert" size="label" tone="danger">
      {children}
    </Text>
  ) : null;
}
