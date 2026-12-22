import { cn } from "@ctrl-ui/react/lib/cn";
import { Text } from "@ctrl-ui/react/ui/typography";
import {
  ChatCircleIcon,
  EnvelopeSimpleIcon,
  GlobeSimpleIcon,
  LockSimpleIcon,
  WarningCircleIcon,
} from "@phosphor-icons/react/ssr";

const CHANNEL_ICONS = {
  chat: ChatCircleIcon,
  email: EnvelopeSimpleIcon,
  public: GlobeSimpleIcon,
  team: LockSimpleIcon,
} as const;

export interface ComposerAudience {
  channel: keyof typeof CHANNEL_ICONS;
  /** From the delivery rules: "Emailed to Sofia from support@acme.com". */
  text: string;
}

interface ComposerFootProps {
  audience?: ComposerAudience;
  className?: string;
  error: string | null;
  id: string;
}

/** Who gets it, or what went wrong, in the same place so nothing jumps. */
export function ComposerFoot({
  audience,
  className,
  error,
  id,
}: ComposerFootProps) {
  const Icon = error
    ? WarningCircleIcon
    : CHANNEL_ICONS[audience?.channel ?? "chat"];
  const text = error ?? audience?.text;
  return (
    <div className={cn("min-w-0", className)} id={id} role="status">
      {text ? (
        <Text
          as="span"
          className="flex items-start gap-1.5"
          size="label"
          tone={error ? "danger" : "muted"}
        >
          <Icon aria-hidden="true" className="mt-0.5 size-3.75 shrink-0" />
          {text}
        </Text>
      ) : null}
    </div>
  );
}
