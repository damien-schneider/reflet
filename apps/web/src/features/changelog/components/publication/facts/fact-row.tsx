import { Text } from "@ctrl-ui/react/ui/typography";

interface FactRowProps {
  children: React.ReactNode;
  label: string;
}

/** "Version 4.2": the key on the left, its value or control on the right. */
export function FactRow({ children, label }: FactRowProps) {
  return (
    <div className="flex min-h-7.5 items-center gap-2">
      <Text as="dt" className="w-26 shrink-0" size="label" tone="muted">
        {label}
      </Text>
      <dd className="flex min-w-0 flex-1 items-center">{children}</dd>
    </div>
  );
}
