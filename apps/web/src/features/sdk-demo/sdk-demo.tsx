"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { Heading, Text } from "@ctrl-ui/react/ui/typography";
import { CreditCard, DownloadSimple, Stack } from "@phosphor-icons/react";
import { useId, useState } from "react";
import { RefletFeedback } from "reflet-sdk/feedback";

const INVOICES = [
  { amount: "€49.00", date: "Sep 1, 2026", id: "INV-2026-009" },
  { amount: "€49.00", date: "Aug 1, 2026", id: "INV-2026-008" },
  { amount: "€49.00", date: "Jul 1, 2026", id: "INV-2026-007" },
  { amount: "€49.00", date: "Jun 1, 2026", id: "INV-2026-006" },
];

/** Nothing is sent from here, so the widget must not promise that somebody reads or answers. */
const DEMO_LABELS = {
  contactLine: "On your site, {name} could write to {email}",
  noContactLine: "On your site, nobody could reply without an email",
  successMessage:
    "This page is a demo, so nothing was sent. On your site, your team sees it at once.",
};

const NAVIGATION = [
  { href: "#overview", label: "Overview" },
  { href: "#plan", label: "Your plan" },
  { href: "#invoices", isCurrent: true, label: "Billing" },
];

function DemoSidebar() {
  return (
    <aside className="bg-side hidden w-56 shrink-0 flex-col p-4 md:flex">
      <div className="mb-8 flex h-9 items-center gap-2.5 px-3">
        <Stack aria-hidden size={20} weight="duotone" />
        <Text as="span" weight="semibold">
          Forma
        </Text>
      </div>
      <nav aria-label="Workspace" className="flex flex-col gap-0.5">
        {NAVIGATION.map(({ href, isCurrent, label }) => (
          <a
            aria-current={isCurrent ? "page" : undefined}
            className="hover:bg-hover aria-[current=page]:bg-selected flex h-9 items-center rounded-lg px-3"
            href={href}
            key={href}
          >
            <Text as="span" tone={isCurrent ? "default" : "muted"}>
              {label}
            </Text>
          </a>
        ))}
      </nav>
      <div className="mt-auto px-3 pb-2">
        <Text as="p" size="label">
          Studio workspace
        </Text>
        <Text as="p" size="caption" tone="muted">
          Pro plan, 3 members
        </Text>
      </div>
    </aside>
  );
}

function CurrentPlan() {
  const [showPlan, setShowPlan] = useState(false);
  const planDetailsId = useId();
  return (
    <div className="bg-well rounded-xl p-6">
      <Text as="p" size="label" tone="muted">
        Current plan
      </Text>
      <div className="mt-3 flex items-baseline gap-2">
        <Heading level={2} size="heading-1">
          Pro
        </Heading>
        <Text as="span" numeric tone="muted">
          €49 a month
        </Text>
      </div>
      <Text as="p" className="mt-2 text-pretty" tone="muted">
        Everything your studio needs to do its best work.
      </Text>
      <Button
        aria-controls={planDetailsId}
        aria-expanded={showPlan}
        className="mt-5"
        onClick={() => setShowPlan(!showPlan)}
        size="sm"
        variant="surface"
      >
        {showPlan ? "Hide plan details" : "Manage plan"}
      </Button>
      {showPlan ? (
        <Text
          as="p"
          className="mt-4 text-pretty"
          id={planDetailsId}
          tone="muted"
        >
          3 members, unlimited projects and 100 GB of storage. This workspace is
          a demo.
        </Text>
      ) : null}
    </div>
  );
}

function PaymentMethod() {
  return (
    <div className="bg-well rounded-xl p-6">
      <Text as="p" size="label" tone="muted">
        Payment method
      </Text>
      <div className="mt-4 flex items-center gap-3">
        <CreditCard aria-hidden size={24} />
        <div>
          <Text as="p" weight="medium">
            Visa ending in 4242
          </Text>
          <Text as="p" numeric size="label" tone="muted">
            Expires 08/2028
          </Text>
        </div>
      </div>
      <Text as="p" className="mt-5 text-pretty" tone="muted">
        Your next invoice is on October 1, 2026.
      </Text>
    </div>
  );
}

function InvoiceHistory() {
  const [downloaded, setDownloaded] = useState<string | null>(null);
  return (
    <section className="mt-12" id="invoices">
      <Heading className="mb-3" level={2} size="heading-3">
        Invoice history
      </Heading>
      <ul className="-mx-3">
        {INVOICES.map((invoice) => (
          <li
            className="hover:bg-hover flex min-h-14 items-center gap-4 rounded-lg px-3 py-2"
            key={invoice.id}
          >
            <div className="min-w-0 flex-1">
              <Text as="p" weight="medium">
                {invoice.date}
              </Text>
              <Text as="p" numeric size="label" tone="muted">
                {invoice.id}
              </Text>
            </div>
            <Text
              as="span"
              className="hidden sm:inline"
              size="label"
              tone="muted"
            >
              Paid
            </Text>
            <Text as="span" className="text-right sm:w-24" numeric>
              {invoice.amount}
            </Text>
            <Button
              aria-label={`Download ${invoice.id}`}
              iconOnly
              onClick={() => setDownloaded(invoice.id)}
              size="sm"
              variant="ghost"
            >
              <DownloadSimple aria-hidden />
            </Button>
          </li>
        ))}
      </ul>
      <Text as="p" className="mt-3 min-h-5" role="status" tone="muted">
        {downloaded
          ? `${downloaded} is a sample invoice. Downloads work in a connected workspace.`
          : null}
      </Text>
    </section>
  );
}

/** A made-up product with the real widget on it. Nothing written here is kept. */
export function SdkDemo() {
  return (
    <div className="bg-background text-foreground flex min-h-dvh" id="overview">
      <DemoSidebar />
      <main className="mx-auto w-full max-w-4xl min-w-0 px-6 pt-8 pb-64 sm:px-10 sm:pt-12">
        <Text as="p" className="mb-8" size="label" tone="muted">
          This is a sample app with the Reflet widget on it. Nothing you send
          from here is kept.
        </Text>
        <Heading level={1}>Plans & billing</Heading>
        <Text as="p" className="mt-2 mb-8" tone="muted">
          Manage your subscription, payment details and invoices.
        </Text>
        <section className="grid gap-4 sm:grid-cols-2" id="plan">
          <CurrentPlan />
          <PaymentMethod />
        </section>
        <InvoiceHistory />
      </main>
      <RefletFeedback
        baseUrl="/api/sdk-demo"
        dismissForDays={7}
        labels={DEMO_LABELS}
        publicKey="fb_pub_demo"
        theme="auto"
      />
    </div>
  );
}
