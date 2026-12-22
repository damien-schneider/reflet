import { ButtonLink } from "@ctrl-ui/react/ui/button";
import { ArrowUpRight } from "@phosphor-icons/react/ssr";
import { ArrowLink } from "@/components/list/arrow-link";

export interface PageLinkTarget {
  href: string;
  label: string;
}

/** A quiet way to more. The arrow says when it leaves reflet.app. */
export function PageLink({ href, label }: PageLinkTarget) {
  if (href.startsWith("/")) {
    return <ArrowLink href={href}>{label}</ArrowLink>;
  }
  const isWebsite = href.startsWith("https://");
  return (
    <ButtonLink
      className="[--cui-button-gap:0.125rem] [--cui-button-padding-inline:0px]"
      render={
        <a
          href={href}
          rel={isWebsite ? "noopener" : undefined}
          target={isWebsite ? "_blank" : undefined}
        >
          {label}
          {isWebsite ? <ArrowUpRight aria-hidden="true" /> : null}
        </a>
      }
      variant="quiet"
    />
  );
}
