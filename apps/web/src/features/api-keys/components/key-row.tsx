import { Badge } from "@ctrl-ui/react/ui/badge";
import { Switch } from "@ctrl-ui/react/ui/switch";
import { Text } from "@ctrl-ui/react/ui/typography";
import { CopyButton } from "@/components/copy-button";
import { DisclosureRow } from "@/components/list/rows/disclosure-row";
import { RowCell, RowTitle } from "@/components/list/rows/row-card";
import { KEY_GRID } from "@/features/api-keys/components/key-columns";
import { KeyDetail } from "@/features/api-keys/components/key-detail";
import type { KeyActions } from "@/features/api-keys/hooks/use-keys";
import { summarizeDomains } from "@/features/api-keys/lib/key-domains";
import type { WorkspaceKey } from "@/features/api-keys/lib/key-facts";
import {
  isNewKey,
  keyLastUsed,
  keyOrigin,
} from "@/features/api-keys/lib/key-facts";

function KeyDomains({ apiKey }: { apiKey: WorkspaceKey }) {
  const domains = apiKey.allowedDomains ?? [];
  if (domains.length > 0) {
    return (
      <Text className="truncate" title={domains.join(", ")} tone="muted">
        {summarizeDomains(domains)}
      </Text>
    );
  }
  /** A CLI key is never in a browser, so an open list is what it needs. */
  const isOpenDoor = apiKey.isActive && apiKey.source !== "cli";
  return <Text tone={isOpenDoor ? "warning" : "muted"}>Any domain</Text>;
}

interface KeyRowProps {
  actions: KeyActions;
  apiKey: WorkspaceKey;
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
}

export function KeyRow({ actions, apiKey, isOpen, onOpenChange }: KeyRowProps) {
  return (
    <DisclosureRow
      detail={<KeyDetail actions={actions} apiKey={apiKey} />}
      gridClass={KEY_GRID}
      isOpen={isOpen}
      onOpenChange={onOpenChange}
      title={
        <RowTitle
          badge={
            isNewKey(apiKey) ? (
              <Badge color="neutral" size="sm">
                New
              </Badge>
            ) : null
          }
          isQuiet={!apiKey.isActive}
          sub={keyOrigin(apiKey)}
          title={apiKey.name}
        />
      }
    >
      <RowCell className="max-md:order-2 max-md:col-span-2" label="Public key">
        <Text className="truncate" mono size="label" tone="muted">
          {apiKey.publicKey}
        </Text>
        <span className="relative z-1">
          <CopyButton
            label={`Copy public key of ${apiKey.name}`}
            size="xs"
            value={apiKey.publicKey}
          />
        </span>
      </RowCell>
      <RowCell
        className="max-md:order-3 max-md:col-span-2"
        label="Allowed domains"
      >
        <KeyDomains apiKey={apiKey} />
      </RowCell>
      <RowCell
        className="max-md:order-4 max-md:col-span-2"
        isNamed
        label="Last used"
      >
        <Text className="truncate" tone="muted">
          {keyLastUsed(apiKey)}
        </Text>
      </RowCell>
      <RowCell className="max-md:order-1 max-md:justify-end" isControl>
        <Switch
          aria-label={`${apiKey.name} is active`}
          checked={apiKey.isActive}
          onCheckedChange={(isActive) => actions.setActive(apiKey, isActive)}
        />
      </RowCell>
    </DisclosureRow>
  );
}
