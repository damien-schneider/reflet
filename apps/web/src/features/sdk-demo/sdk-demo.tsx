"use client";

import { Badge } from "@ctrl-ui/react/ui/badge";
import { Button } from "@ctrl-ui/react/ui/button";
import { Card, CardContent } from "@ctrl-ui/react/ui/card";
import {
  ArrowDown,
  ArrowUpRight,
  CreditCard,
  Stack,
} from "@phosphor-icons/react";
import { useId, useState } from "react";
import { RefletFeedback } from "reflet-sdk/feedback";

const INVOICES = [
  { amount: "€49.00", date: "Sep 1, 2026", id: "INV-2026-009" },
  { amount: "€49.00", date: "Aug 1, 2026", id: "INV-2026-008" },
  { amount: "€49.00", date: "Jul 1, 2026", id: "INV-2026-007" },
  { amount: "€49.00", date: "Jun 1, 2026", id: "INV-2026-006" },
];

function DemoSidebar() {
  return (
    <aside className="border-border bg-muted/20 hidden w-56 shrink-0 flex-col border-r p-6 md:flex">
      <div className="mb-12 flex items-center gap-3 text-lg font-semibold">
        <Stack aria-hidden size={24} weight="duotone" />
        Forma
      </div>
      <span className="text-caption text-muted-foreground mb-4 font-medium">
        Workspace
      </span>
      <nav aria-label="Workspace" className="flex flex-col gap-2 text-sm">
        <a
          className="text-muted-foreground hover:bg-muted rounded-lg px-3 py-2"
          href="#overview"
        >
          Overview
        </a>
        <a
          className="text-muted-foreground hover:bg-muted rounded-lg px-3 py-2"
          href="#plan"
        >
          Your plan
        </a>
        <a
          aria-current="page"
          className="bg-muted flex items-center gap-2 rounded-lg px-3 py-2 font-medium"
          href="#invoices"
        >
          <CreditCard aria-hidden size={16} />
          Billing
        </a>
      </nav>
      <div className="border-border mt-auto border-t pt-5 text-xs">
        <p className="font-medium">Studio workspace</p>
        <p className="text-muted-foreground mt-1">Pro plan · 3 members</p>
      </div>
    </aside>
  );
}

function BillingOverview() {
  const [showPlan, setShowPlan] = useState(false);
  const planDetailsId = useId();
  return (
    <section className="grid gap-4 sm:grid-cols-2" id="plan">
      <Card>
        <CardContent>
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground text-sm">Current plan</span>
            <Badge color="green" size="sm">
              Active
            </Badge>
          </div>
          <div className="mt-5 flex items-baseline gap-2">
            <h2 className="text-3xl font-semibold tracking-tight">Pro</h2>
            <span className="text-muted-foreground text-sm tabular-nums">
              €49 / month
            </span>
          </div>
          <p className="text-muted-foreground mt-2 text-sm">
            Everything your studio needs to do its best work.
          </p>
          <Button
            aria-controls={planDetailsId}
            aria-expanded={showPlan}
            className="mt-5"
            onClick={() => setShowPlan(!showPlan)}
            variant="surface"
          >
            {showPlan ? "Hide plan details" : "Manage plan"}
            <ArrowUpRight aria-hidden data-icon="inline-end" size={14} />
          </Button>
          {showPlan && (
            <p
              className="text-muted-foreground mt-4 text-sm text-pretty"
              id={planDetailsId}
            >
              3 members, unlimited projects and 100 GB of storage. This
              workspace is a demo.
            </p>
          )}
        </CardContent>
      </Card>
      <Card>
        <CardContent>
          <span className="text-muted-foreground text-sm">Payment method</span>
          <div className="mt-6 flex items-center gap-3">
            <span className="border-border rounded-md border px-3 py-2 text-xs font-semibold italic">
              VISA
            </span>
            <div>
              <p className="text-sm font-medium">Visa ending in 4242</p>
              <p className="text-muted-foreground mt-1 text-xs tabular-nums">
                Expires 08/2028
              </p>
            </div>
          </div>
          <p className="text-muted-foreground mt-6 text-sm">
            Your next invoice is on October 1, 2026.
          </p>
        </CardContent>
      </Card>
    </section>
  );
}

function InvoiceHistory() {
  const [downloaded, setDownloaded] = useState<string | null>(null);
  return (
    <section className="mt-10" id="invoices">
      <div className="mb-5 flex items-center justify-between">
        <h2 className="text-lg font-semibold tracking-tight">
          Invoice history
        </h2>
        <span className="text-muted-foreground text-xs">2026</span>
      </div>
      <Card className="[--cui-card-padding-block:0px]">
        <div className="divide-border divide-y">
          {INVOICES.map((invoice) => (
            <div
              className="flex items-center gap-4 px-4 py-5 sm:px-6"
              key={invoice.id}
            >
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium">{invoice.date}</p>
                <p className="text-muted-foreground mt-1 text-xs tabular-nums">
                  {invoice.id}
                </p>
              </div>
              <Badge
                className="hidden sm:inline-flex"
                size="sm"
                variant="outline"
              >
                Paid
              </Badge>
              <span className="text-right text-sm font-medium tabular-nums sm:w-28">
                {invoice.amount}
              </span>
              <Button
                aria-label={`Download ${invoice.id}`}
                iconOnly
                onClick={() => setDownloaded(invoice.id)}
                variant="ghost"
              >
                <ArrowDown aria-hidden size={18} />
              </Button>
            </div>
          ))}
        </div>
      </Card>
      <p className="text-muted-foreground mt-3 min-h-5 text-sm" role="status">
        {downloaded
          ? `${downloaded} is a sample invoice. Downloads work in a connected workspace.`
          : null}
      </p>
    </section>
  );
}

export function SdkDemo() {
  return (
    <div className="bg-background text-foreground flex min-h-dvh" id="overview">
      <DemoSidebar />
      <div className="min-w-0 flex-1">
        <header className="border-border flex h-16 items-center justify-between border-b px-6 sm:px-10">
          <span className="text-muted-foreground text-sm">
            <span className="hidden sm:inline">Workspace / </span>
            <span className="text-foreground">Billing</span>
          </span>
          <Badge variant="outline">SDK preview · no data sent</Badge>
        </header>
        <main className="mx-auto max-w-5xl px-6 pt-8 pb-64 sm:px-10 sm:pt-12">
          <div className="mb-8">
            <p className="text-caption text-muted-foreground mb-2">
              Studio workspace
            </p>
            <h1 className="text-3xl font-semibold tracking-tight text-balance">
              Plans & billing
            </h1>
            <p className="text-muted-foreground mt-3 text-sm">
              Manage your subscription, payment details and invoices.
            </p>
          </div>
          <BillingOverview />
          <InvoiceHistory />
        </main>
      </div>
      <RefletFeedback
        baseUrl="/api/sdk-demo"
        dismissForDays={7}
        publicKey="fb_pub_demo"
        theme="auto"
      />
    </div>
  );
}
