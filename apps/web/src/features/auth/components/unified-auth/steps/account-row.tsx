import { Button } from "@ctrl-ui/react/ui/button";
import { Text } from "@ctrl-ui/react/ui/typography";
import { EnvelopeSimple } from "@phosphor-icons/react";

interface AccountRowProps {
  email: string;
  onStartOver: () => void;
}

/** Whose password this is, and the way back to another address. */
export function AccountRow({ email, onStartOver }: AccountRowProps) {
  return (
    <div className="bg-well flex min-h-11 items-center gap-2 rounded-lg py-1 pr-1.5 pl-3">
      <EnvelopeSimple
        aria-hidden="true"
        className="text-muted-foreground size-4 shrink-0"
      />
      <Text as="span" className="min-w-0 flex-1 truncate" title={email}>
        {email}
      </Text>
      <Button onClick={onStartOver} size="sm" type="button" variant="ghost">
        Not you?
      </Button>
      {/* For password managers: which account the password below belongs to. */}
      <input
        aria-hidden="true"
        autoComplete="username"
        className="sr-only"
        name="username"
        readOnly
        tabIndex={-1}
        type="email"
        value={email}
      />
    </div>
  );
}
