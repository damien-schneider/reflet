import { Text } from "@ctrl-ui/react/ui/typography";
import { RefletLockup } from "@/components/brand/reflet-lockup";
import { BASE_URL } from "@/lib/seo-config";

/** Goes away with a paid plan and the setting that hides it. */
export function PortalFooter() {
  return (
    <footer className="flex justify-center px-4 py-10">
      <a
        className="flex min-h-11 items-center gap-2 rounded-md px-3"
        href={BASE_URL}
        rel="noopener"
        target="_blank"
      >
        <Text as="span" size="label" tone="muted">
          Powered by
        </Text>
        <RefletLockup size="sm" />
        <span className="sr-only">(opens in a new tab)</span>
      </a>
    </footer>
  );
}
