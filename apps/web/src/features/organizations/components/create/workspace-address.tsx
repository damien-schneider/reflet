import { Text } from "@ctrl-ui/react/ui/typography";
import { portalAddress } from "@/features/project/lib/root-domain";

interface WorkspaceAddressProps {
  /** Nothing while it is being looked up. */
  address?: { isTaken: boolean; slug: string } | null;
}

/** "Your public page: reflet.app/acme", as the name is typed. */
export function WorkspaceAddress({ address }: WorkspaceAddressProps) {
  return (
    <Text
      aria-live="polite"
      as="p"
      className="min-h-lh text-pretty"
      size="label"
      tone="muted"
    >
      {address ? (
        <>
          {address.isTaken ? "That name is in use. " : null}
          Your public page:{" "}
          <Text as="span" size="label" tone="foreground" weight="medium">
            {portalAddress(address.slug)}
          </Text>
        </>
      ) : (
        "You get a public page with this name in its address."
      )}
    </Text>
  );
}
