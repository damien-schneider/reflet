import {
  PLAN_CURRENCY,
  PLAN_PRICES,
} from "@reflet/backend/convex/billing/plan_limits";
import { SITE_NAME } from "@/lib/page-title";
import { BASE_URL } from "@/lib/seo-config";
import { getBreadcrumbJsonLd } from "@/lib/seo-json-ld";

interface PageDescription {
  description: string;
  name: string;
  path: string;
}

/** What every page says about itself: what it is, and where it sits. */
export function pageJsonLd({ description, name, path }: PageDescription) {
  const { "@context": context, ...breadcrumb } = getBreadcrumbJsonLd([
    { name: SITE_NAME, path: "" },
    { name, path },
  ]);
  return {
    "@context": context,
    "@graph": [
      {
        "@id": `${BASE_URL}${path}`,
        "@type": "WebPage",
        description,
        inLanguage: "en",
        isPartOf: { "@id": `${BASE_URL}/#website` },
        name,
        url: `${BASE_URL}${path}`,
      },
      breadcrumb,
    ],
  };
}

const offer = (name: string, price: number) => ({
  "@type": "Offer",
  name,
  price: price.toFixed(2),
  priceCurrency: PLAN_CURRENCY,
  url: `${BASE_URL}/pricing`,
});

/** Prices for search engines, read from the same place as the page. */
export function plansJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    applicationCategory: "BusinessApplication",
    name: SITE_NAME,
    offers: [
      offer("Free", PLAN_PRICES.free.monthly),
      offer("Pro, paid monthly", PLAN_PRICES.pro.monthly),
      offer("Pro, paid yearly", PLAN_PRICES.pro.yearly),
    ],
    operatingSystem: "Web",
    url: BASE_URL,
  };
}

interface Question {
  answer: string;
  question: string;
}

/** Only for a page that shows these questions. */
export function questionsJsonLd(questions: readonly Question[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: questions.map(({ answer, question }) => ({
      "@type": "Question",
      acceptedAnswer: { "@type": "Answer", text: answer },
      name: question,
    })),
  };
}
