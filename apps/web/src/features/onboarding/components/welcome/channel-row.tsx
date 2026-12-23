import { ButtonLink } from "@ctrl-ui/react/ui/button";
import { Switch } from "@ctrl-ui/react/ui/switch";
import { Text } from "@ctrl-ui/react/ui/typography";
import Link from "next/link";
import { useId } from "react";
import { GithubMark } from "@/components/brand/github-mark";
import { ProductIcon } from "@/components/brand/product-icon";
import type {
  ChannelLink,
  ChannelSwitch,
} from "@/features/onboarding/lib/channels";

interface ChannelRowProps {
  /** A switch, or a link to where it is set up. */
  children: React.ReactNode;
  hint: string;
  hintId: string;
  icon: ChannelLink["icon"];
  label: string;
  labelId: string;
}

function ChannelRow({
  children,
  hint,
  hintId,
  icon,
  label,
  labelId,
}: ChannelRowProps) {
  return (
    <li className="flex items-center gap-4">
      <span className="text-muted-foreground flex size-5 shrink-0 items-center justify-center">
        {icon === "github" ? (
          <GithubMark className="size-5" />
        ) : (
          <ProductIcon name={icon} />
        )}
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <Text as="span" id={labelId} weight="medium">
          {label}
        </Text>
        <Text
          as="span"
          className="text-pretty wrap-anywhere"
          id={hintId}
          size="label"
          tone="muted"
        >
          {hint}
        </Text>
      </span>
      {children}
    </li>
  );
}

interface SwitchChannelProps {
  channel: ChannelSwitch;
  isOn: boolean;
  onChange: (isOn: boolean) => void;
}

export function SwitchChannel({ channel, isOn, onChange }: SwitchChannelProps) {
  const id = useId();
  const ids = { hintId: `${id}-hint`, labelId: `${id}-label` };
  return (
    <ChannelRow {...channel} {...ids}>
      <Switch
        aria-describedby={ids.hintId}
        aria-labelledby={ids.labelId}
        checked={isOn}
        onCheckedChange={onChange}
      />
    </ChannelRow>
  );
}

export function LinkChannel({
  channel,
  href,
}: {
  channel: ChannelLink;
  href: string;
}) {
  const id = useId();
  return (
    <ChannelRow {...channel} hintId={`${id}-hint`} labelId={`${id}-label`}>
      <ButtonLink
        aria-label={`Set up ${channel.label}`}
        render={<Link href={href} />}
        size="sm"
        variant="surface"
      >
        Set up
      </ButtonLink>
    </ChannelRow>
  );
}
