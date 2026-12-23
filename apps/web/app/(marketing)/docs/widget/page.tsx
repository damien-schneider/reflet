import { docsMetadata } from "@/components/docs/catalogue/docs-metadata";
import { WIDGET_PAGES } from "@/components/docs/catalogue/widget-pages";
import { DocsPage } from "@/components/docs/page/docs-page";
import { DocsSection } from "@/components/docs/page/docs-section";
import { GuideRows } from "@/components/docs/page/guide-rows";
import { DocsList, DocsText } from "@/components/docs/prose/docs-prose";

const PAGE = WIDGET_PAGES.choose;

export const metadata = docsMetadata(PAGE);

export default function WidgetOverviewPage() {
  return (
    <DocsPage page={PAGE}>
      <DocsSection id="widgets" page={PAGE}>
        <GuideRows
          guides={[
            {
              description:
                "For React apps. People send a message with a screenshot and the element they mean. Start here.",
              href: WIDGET_PAGES.feedbackCollector.href,
              title: "Feedback collector",
            },
            {
              description:
                "For any site. People read what others asked for, vote and post, and see your roadmap and releases.",
              href: WIDGET_PAGES.feedbackBoard.href,
              title: "Feedback board",
            },
            {
              description:
                "For any site. Your latest releases, in a card or behind your own button.",
              href: WIDGET_PAGES.changelog.href,
              title: "Changelog",
            },
            {
              description:
                "For any site. A conversation with your team, answered from the Inbox.",
              href: WIDGET_PAGES.chat.href,
              title: "Live chat",
            },
          ]}
        />
        <DocsText>
          Each one is its own script tag or component, so a page only loads what
          you add.
        </DocsText>
      </DocsSection>
      <DocsSection id="access" page={PAGE}>
        <DocsList
          items={[
            "Feedback and changelog use your public key, `fb_pub_`. It is in Developers, Keys. Live chat uses the id in its own tag.",
            "The board and the changelog show public data, so they stay hidden while your portal is private. The React collector still sends reports.",
            "If a key has a list of domains, add every site that shows a widget, port included.",
            "A secret key, `fb_sec_`, never belongs in a page.",
          ]}
        />
      </DocsSection>
      <DocsSection id="settings" page={PAGE}>
        <DocsText>
          Settings, Widgets decides where the feedback board sits, what its
          button says, who can post, whether people can attach screenshots, and
          if the roadmap and release notes show. The script reads it on every
          page load, so a change reaches your site without a deploy.
        </DocsText>
        <DocsText>
          What you write in the page wins over these settings. The React
          collector is set up in your code, with [its
          props](/docs/widget/floating-feedback#props). Who can post, and
          whether screenshots are allowed, holds for both.
        </DocsText>
      </DocsSection>
    </DocsPage>
  );
}
