import { ButtonLink } from "@ctrl-ui/react/ui/button";
import Link from "next/link";
import { DetailPage } from "@/components/page/detail-page";
import { TopBar } from "@/components/page/top-bar";
import { MissingItem } from "@/components/state/missing-item";
import { missingTitle } from "@/components/state/missing-title";

interface MissingPageProps {
  /** The page this one was opened from. */
  list: { href: string; label: string };
  thing: string;
}

/** The page of a request, a release or a survey that is not there. */
export function MissingPage({ list, thing }: MissingPageProps) {
  return (
    <DetailPage
      bar={
        <TopBar
          back={list}
          crumbs={[list, { label: "Not found" }]}
          tabName={missingTitle(thing)}
        />
      }
    >
      <MissingItem
        action={
          <ButtonLink render={<Link href={list.href} />} variant="surface">
            {`See all ${thing}s`}
          </ButtonLink>
        }
        headingLevel={1}
        thing={thing}
      />
    </DetailPage>
  );
}
