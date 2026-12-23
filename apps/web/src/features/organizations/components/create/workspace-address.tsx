import { Text } from "@ctrl-ui/react/ui/typography";
import { portalAddress } from "@/features/project/lib/root-domain";

interface WorkspaceAddressProps {
  /** Nothing while it is being looked up. */
  address?: { isTaken: boolean; slug: string } | null;
}

/** "Your page for customers: reflet.app/acme", as the name is typed. */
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
          Your page for customers:{" "}
          <Text as="span" size="label" tone="foreground" weight="medium">
            {portalAddress(address.slug)}
          </Text>
          . It stays private until you publish it.
        </>
      ) : (
        "You get a page for customers with this name in its address. It stays private until you publish it."
      )}
    </Text>
  );
}
