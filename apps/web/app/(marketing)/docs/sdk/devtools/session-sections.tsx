import { SDK_PAGES } from "@/components/docs/catalogue/sdk-pages";
import { CodeBlock } from "@/components/docs/code/code-block";
import {
  DocsSection,
  DocsSubsection,
} from "@/components/docs/page/docs-section";
import {
  DocsList,
  DocsNote,
  DocsText,
} from "@/components/docs/prose/docs-prose";
import { REDACTED } from "./devtools-examples";

const PAGE = SDK_PAGES.devtools;

function CapturedData() {
  return (
    <DocsSubsection title="What is recorded">
      <DocsList
        items={[
          "Your microphone, the address and title of the page, scrolling, clicks, the elements you point at, marks and screenshots.",
          "Not your keystrokes, not network calls, and no other tab or app.",
          "Fields are blanked in screenshots, and password and card fields are hidden. Other text on the page is visible. Hide a part of it like this:",
        ]}
      />
      <CodeBlock code={REDACTED} language="html" />
      <DocsText>
        A recording holds 30 minutes, 60 screenshots and 5,000 events. It pauses
        when its tab is hidden, and you can go on after a reload.
      </DocsText>
    </DocsSubsection>
  );
}

function DataFlow() {
  return (
    <DocsSubsection title="Where it goes">
      <DocsText>
        Sound and screenshots are sent to Reflet while you record. OpenRouter
        passes the sound to ElevenLabs Scribe, with zero data retention
        requested, and Reflet deletes it after it became text, or after 24
        hours. If you turn on telling speakers apart, Mistral gets the sound too
        and may keep it for 30 days, without training on it. The text and the
        screenshots stay for your review.
      </DocsText>
      <DocsNote>
        Signing out removes what this browser still holds. To remove a recording
        from Reflet, delete it in the panel.
      </DocsNote>
    </DocsSubsection>
  );
}

export function RecordingSection() {
  return (
    <DocsSection id="sessions" page={PAGE}>
      <DocsText>
        Talk through what should change while you click through your app. Open
        Sessions, then Start session. You need to be signed in as a member, on
        HTTPS or localhost, and allow the microphone. Nothing is recorded before
        that, and a recording is yours alone until you share it.
      </DocsText>
      <CapturedData />
      <DataFlow />
      <DocsSubsection title="Hand it to an agent">
        <DocsText>
          Afterwards, read the transcript and keep the suggestions you agree
          with. Keeping one creates nothing. Add it to your board, or pick
          several and choose Copy brief or Download .zip: the brief and its
          screenshots, ready for a coding agent. To let an agent follow while
          you talk, use [Reflet Live](/docs/cli#live).
        </DocsText>
      </DocsSubsection>
    </DocsSection>
  );
}

export function TroubleSection() {
  return (
    <DocsSection id="troubleshooting" page={PAGE}>
      <DocsList
        items={[
          "**The panel says the route is missing.** Check the path of the route or the plugin, and restart the development server.",
          "**403 from the route.** Use localhost, or add your host name to `allowedHosts`. Never open a development server to the internet.",
          "**Connect is not offered.** It needs a public key and a local address. For recordings, pick an account that is already connected on this machine.",
          "**An element has no source.** Only React elements in development have one, and files in `node_modules` do not open.",
          "**Recording does not start.** Allow the microphone and storage for the site, and sign in again if your access was removed.",
        ]}
      />
    </DocsSection>
  );
}
