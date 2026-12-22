import { docsMetadata } from "@/components/docs/catalogue/docs-metadata";
import { START_PAGES } from "@/components/docs/catalogue/start-pages";
import { DocsPage } from "@/components/docs/page/docs-page";
import { DocsSection } from "@/components/docs/page/docs-section";
import {
  DocsList,
  DocsNote,
  DocsText,
} from "@/components/docs/prose/docs-prose";
import { PlanSection, ReviewSection } from "./request-sections";
import { FIRST_STEPS, SETTINGS_PAGES } from "./workspace-guide";

const PAGE = START_PAGES.usingReflet;

export const metadata = docsMetadata(PAGE);

function ReleasesSection() {
  return (
    <DocsSection id="releases" page={PAGE}>
      <DocsText>
        In Changelog, write a release and link the requests it answers. Say what
        changed for the reader, then publish it now or pick a time. Until then
        it is a draft that only your team sees.
      </DocsText>
      <DocsText>
        Before you publish, Reflet shows what happens next: which stage the
        linked requests move to, who gets the email, and whether GitHub gets a
        release too. Release emails are part of Pro. People confirm their
        address before the first one, and every email has a link to stop.
      </DocsText>
      <DocsText>
        Releases appear on your portal and in the [changelog
        widget](/docs/widget/changelog-widget). With Pro, Changelog, Release
        emails tells you what arrived and what was opened.
      </DocsText>
    </DocsSection>
  );
}

function SupportSection() {
  return (
    <DocsSection id="support" page={PAGE}>
      <DocsText>
        Owners and admins answer customers in Inbox, whether they wrote on your
        support page, in the [chat on your site](/docs/widget/live-chat) or by
        email. You turn each of them on where you need it.
      </DocsText>
      <DocsText>
        If a message asks for something new, make a request from it. The
        customer stays linked, so you know who to tell when it ships.
      </DocsText>
      <DocsText>
        To answer from your own address, set it up in Settings, Support email.
        It needs a few DNS records and a forwarding rule, and it is part of Pro.
      </DocsText>
    </DocsSection>
  );
}

function StatusSection() {
  return (
    <DocsSection id="status" page={PAGE}>
      <DocsText>
        In Status, add the address of a service. Reflet checks it, opens an
        incident when it stops answering, and alerts your team in Slack, in
        Discord or through a webhook. Checks run every five minutes, or every
        minute with Pro.
      </DocsText>
      <DocsText>
        You choose which services the public page shows. Write updates while an
        incident is open, and announce maintenance before it starts. Visitors
        can follow the page by email.
      </DocsText>
    </DocsSection>
  );
}

export default function UsingRefletPage() {
  return (
    <DocsPage page={PAGE}>
      <DocsSection id="first-feedback" page={PAGE}>
        <DocsList items={FIRST_STEPS} ordered />
        <DocsText>
          To collect requests inside your product, add a [widget](/docs/widget)
          or build your own with the [SDK](/docs/sdk/installation). Your team
          can also leave notes and record a walk through your app with the
          [developer tools](/docs/sdk/devtools).
        </DocsText>
      </DocsSection>
      <ReviewSection />
      <PlanSection />
      <ReleasesSection />
      <SupportSection />
      <DocsSection id="surveys" page={PAGE}>
        <DocsText>
          In Surveys, write a few questions, choose who sees them and when, and
          put the survey live. Share its link, or [show it inside your
          app](/docs/sdk/surveys). Pause or close it whenever you like.
        </DocsText>
        <DocsText>
          Open a survey to read the answers, compare groups and export a CSV
          file.
        </DocsText>
      </DocsSection>
      <StatusSection />
      <DocsSection id="settings" page={PAGE}>
        <DocsList items={SETTINGS_PAGES} />
        <DocsNote>
          Something is missing? It may need another role or [plan](/pricing).
          When you host Reflet yourself, email, AI, billing and GitHub need
          their own keys first.
        </DocsNote>
      </DocsSection>
    </DocsPage>
  );
}
