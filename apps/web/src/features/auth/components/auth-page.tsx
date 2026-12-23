import { ButtonLink } from "@ctrl-ui/react/ui/button";
import { ArrowLeft } from "@phosphor-icons/react/dist/ssr";
import Link from "next/link";
import type { ReactNode } from "react";
import { RefletLockup } from "@/components/brand/reflet-lockup";

/** A page before the app: the way back on top, one card in the middle. */
export function AuthPage({ children }: { children: ReactNode }) {
  return (
    <div className="bg-background flex min-h-dvh flex-col">
      <header className="flex h-19 shrink-0 items-center justify-between gap-4 px-5 md:px-16">
        <Link className="rounded-sm" href="/">
          <RefletLockup />
        </Link>
        <ButtonLink
          className="max-[19rem]:hidden"
          render={<Link href="/" />}
          size="md"
          variant="ghost"
        >
          <ArrowLeft aria-hidden="true" data-icon="inline-start" />
          Back to reflet.app
        </ButtonLink>
      </header>
      <main className="flex flex-1 justify-center px-5 pt-8 pb-16 sm:items-center sm:pt-0 sm:pb-[12vh]">
        <div className="w-full max-w-100">{children}</div>
      </main>
    </div>
  );
}
