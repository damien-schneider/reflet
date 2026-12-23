import { docsMetadata } from "@/components/docs/catalogue/docs-metadata";
import { REFERENCE_PAGES } from "@/components/docs/catalogue/reference-pages";
import { DocsPage } from "@/components/docs/page/docs-page";
import { DocsSection } from "@/components/docs/page/docs-section";
import { DocsText } from "@/components/docs/prose/docs-prose";
import {
  AuthenticationSection,
  ErrorsSection,
  FirstCallSection,
  LimitsSection,
  MemberSection,
} from "./access-sections";
import { AdminSection } from "./admin-section";
import {
  ReadSection,
  ScreenshotSection,
  SurveySection,
  WidgetConfigSection,
  WriteSection,
} from "./public-sections";

const PAGE = REFERENCE_PAGES.api;

export const metadata = docsMetadata(PAGE);

export default function ApiReferencePage() {
  return (
    <DocsPage page={PAGE}>
      <FirstCallSection />
      <AuthenticationSection />
      <DocsSection id="endpoints" page={PAGE}>
        <DocsText>
          Paths start with `/api/v1`. A `GET` takes its parameters in the
          address, a `POST` takes a JSON object. Use ids from the API, not
          names. Times are milliseconds since 1970.
        </DocsText>
      </DocsSection>
      <WidgetConfigSection />
      <ReadSection />
      <WriteSection />
      <ScreenshotSection />
      <SurveySection />
      <AdminSection />
      <MemberSection />
      <DocsSection id="webhooks" page={PAGE}>
        <DocsText>
          Reflet can call you instead: when a request arrives or moves, and when
          a survey is answered. A failed call is tried twice more, after 1 and
          after 10 minutes. [Set up webhooks](/docs/webhooks).
        </DocsText>
      </DocsSection>
      <LimitsSection />
      <ErrorsSection />
    </DocsPage>
  );
}
