import { COMMON_QUESTIONS } from "@/features/homepage/components/questions/questions-data";
import {
  BASE_URL,
  buildOgImageUrl,
  DEFAULT_DESCRIPTION,
  SITE_NAME,
} from "@/lib/seo-config";

export function getBreadcrumbJsonLd(items: { name: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      item: `${BASE_URL}${item.path}`,
      name: item.name,
      position: index + 1,
    })),
  };
}

/** What the site is, who is behind it, what it sells and what people ask. */
export function getHomePageJsonLd() {
  return {
    "@context": "https://schema.org",
    "@graph": [
      getWebSiteJsonLd(),
      getOrganizationJsonLd(),
      getProductJsonLd(),
      getHomePageFaqJsonLd(),
    ],
  };
}

function getWebSiteJsonLd() {
  return {
    "@id": `${BASE_URL}/#website`,
    "@type": "WebSite",
    description: DEFAULT_DESCRIPTION,
    inLanguage: "en-US",
    name: SITE_NAME,
    publisher: {
      "@id": `${BASE_URL}/#organization`,
    },
    url: BASE_URL,
  };
}

function getOrganizationJsonLd() {
  return {
    "@id": `${BASE_URL}/#organization`,
    "@type": "Organization",
    description: DEFAULT_DESCRIPTION,
    image: { "@id": `${BASE_URL}/#logo` },
    knowsAbout: [
      "Product feedback management",
      "Feature request voting",
      "Product roadmap",
      "Changelog and release notes",
      "User feedback collection",
    ],
    logo: {
      "@id": `${BASE_URL}/#logo`,
      "@type": "ImageObject",
      caption: SITE_NAME,
      contentUrl: `${BASE_URL}/logo.png`,
      height: 512,
      inLanguage: "en-US",
      url: `${BASE_URL}/logo.png`,
      width: 512,
    },
    name: SITE_NAME,
    sameAs: [
      "https://github.com/damien-schneider/reflet",
      "https://x.com/reflet_app",
    ],
    url: BASE_URL,
  };
}

function getProductJsonLd() {
  return {
    "@type": "SoftwareApplication",
    applicationCategory: "BusinessApplication",
    description: DEFAULT_DESCRIPTION,
    featureList: [
      "In-app feedback widget with screenshots",
      "Feature request voting",
      "Public board and roadmap",
      "Changelog and release notes",
      "One-question surveys",
      "Coding agent workflow for Claude Code and Codex",
      "REST API and webhooks",
    ],
    name: SITE_NAME,
    offers: {
      "@type": "Offer",
      description: "Free plan, no card and no time limit",
      price: "0",
      priceCurrency: "EUR",
    },
    operatingSystem: "Web",
  };
}

function getHomePageFaqJsonLd() {
  return {
    "@id": `${BASE_URL}/#faq`,
    "@type": "FAQPage",
    mainEntity: COMMON_QUESTIONS.map((item) => ({
      "@type": "Question",
      acceptedAnswer: { "@type": "Answer", text: item.answer },
      name: item.question,
    })),
  };
}

export function getOrgPageJsonLd(options: {
  orgName: string;
  orgSlug: string;
  description?: string;
}) {
  const { orgName, orgSlug, description } = options;
  const url = `${BASE_URL}/${orgSlug}`;

  return {
    "@context": "https://schema.org",
    "@type": "WebPage",
    about: {
      "@type": "Organization",
      name: orgName,
    },
    description:
      description ?? `Submit feedback and track the roadmap for ${orgName}`,
    isPartOf: {
      "@id": `${BASE_URL}/#website`,
      "@type": "WebSite",
    },
    name: `${orgName} - Feedback & Roadmap`,
    url,
  };
}

export function getBlogPostJsonLd(options: {
  title: string;
  description: string;
  slug: string;
  datePublished: string;
  dateModified?: string;
  author: string;
  tags: string[];
  ogImage?: string;
}) {
  const {
    title,
    description,
    slug,
    datePublished,
    dateModified,
    author,
    tags,
    ogImage,
  } = options;

  return {
    "@context": "https://schema.org",
    "@type": "Article",
    author: {
      "@type": "Person",
      name: author,
    },
    dateModified: dateModified ?? datePublished,
    datePublished,
    description,
    headline: title,
    image: new URL(ogImage ?? buildOgImageUrl(title, description), BASE_URL)
      .href,
    keywords: tags.join(", "),
    mainEntityOfPage: {
      "@id": `${BASE_URL}/blog/${slug}`,
      "@type": "WebPage",
    },
    publisher: {
      "@type": "Organization",
      logo: {
        "@type": "ImageObject",
        url: `${BASE_URL}/logo.png`,
      },
      name: SITE_NAME,
    },
    url: `${BASE_URL}/blog/${slug}`,
  };
}

export function getComparisonJsonLd(options: {
  title: string;
  description: string;
  slug: string;
  competitorName: string;
}) {
  const { title, description, slug, competitorName } = options;

  return {
    "@context": "https://schema.org",
    "@type": "WebPage",
    about: [
      {
        "@type": "SoftwareApplication",
        applicationCategory: "BusinessApplication",
        name: "Reflet",
      },
      {
        "@type": "SoftwareApplication",
        applicationCategory: "BusinessApplication",
        name: competitorName,
      },
    ],
    description,
    name: title,
    url: `${BASE_URL}/blog/${slug}`,
  };
}
