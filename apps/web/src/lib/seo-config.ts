import { env } from "@reflet/env/web";
import type { Metadata, Viewport } from "next";

export const BASE_URL = env.NEXT_PUBLIC_SITE_URL ?? "https://www.reflet.app";
export const SITE_NAME = "Reflet";
const DEFAULT_TITLE =
  "Reflet – Product feedback, votes and a roadmap in your app";
const TITLE_TEMPLATE = `%s | ${SITE_NAME}`;
export const DEFAULT_DESCRIPTION =
  "Collect feedback, votes and bug reports right inside your app. Decide on a roadmap, let your coding agent fix it, and tell everyone who asked when it ships.";

const DEFAULT_KEYWORDS = [
  "product feedback",
  "feature requests",
  "roadmap",
  "user feedback",
  "feedback management",
  "product management",
  "changelog",
  "feature voting",
  "customer feedback",
  "product roadmap",
  "SaaS feedback",
  "user suggestions",
  "feedback board",
  "canny alternative",
  "productboard alternative",
  "featurebase alternative",
  "uservoice alternative",
  "nolt alternative",
  "frill alternative",
  "upvoty alternative",
  "source-available feedback tool",
  "self-hosted feedback",
  "feature request tool",
  "feedback widget",
  "product feedback platform",
];

export const viewport: Viewport = {
  initialScale: 1,
  maximumScale: 5,
  themeColor: [
    { color: "#f5f5f2", media: "(prefers-color-scheme: light)" },
    { color: "#1f201b", media: "(prefers-color-scheme: dark)" },
  ],
  width: "device-width",
};

const DEFAULT_OG_IMAGE = "/api/og";

export const defaultMetadata: Metadata = {
  alternates: {
    types: {
      "application/rss+xml": `${BASE_URL}/feed.xml`,
    },
  },
  appleWebApp: {
    statusBarStyle: "default",
    title: "Reflet",
  },
  applicationName: SITE_NAME,
  authors: [{ name: "Reflet Team", url: BASE_URL }],
  category: "technology",
  classification: "Business Software",
  creator: "Reflet",
  description: DEFAULT_DESCRIPTION,
  formatDetection: {
    address: false,
    email: false,
    telephone: false,
  },
  generator: "Next.js",
  keywords: DEFAULT_KEYWORDS,
  metadataBase: URL.parse(BASE_URL) ?? URL.parse("https://www.reflet.app"),
  openGraph: {
    description: DEFAULT_DESCRIPTION,
    images: [
      {
        alt: "A thousand users. One place to listen. Reflet",
        height: 630,
        type: "image/png",
        url: DEFAULT_OG_IMAGE,
        width: 1200,
      },
    ],
    locale: "en_US",
    siteName: SITE_NAME,
    title: DEFAULT_TITLE,
    type: "website",
    url: BASE_URL,
  },
  publisher: "Reflet",
  referrer: "origin-when-cross-origin",
  robots: {
    follow: true,
    googleBot: {
      follow: true,
      index: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
    index: true,
    nocache: false,
  },
  title: {
    default: DEFAULT_TITLE,
    template: TITLE_TEMPLATE,
  },
  twitter: {
    card: "summary_large_image",
    creator: "@reflet_app",
    description: DEFAULT_DESCRIPTION,
    images: [DEFAULT_OG_IMAGE],
    site: "@reflet_app",
    title: DEFAULT_TITLE,
  },
  verification: {
    // Add your verification codes here when available
    // google: 'your-google-verification-code',
    // yandex: 'your-yandex-verification-code',
    // bing: 'your-bing-verification-code',
  },
};

/**
 * Build an OG image URL that generates a branded image on-the-fly.
 */
export function buildOgImageUrl(
  title: string,
  description?: string,
  type?: string
): string {
  const params = new URLSearchParams({ title });
  if (description) {
    params.set("description", description.slice(0, 160));
  }
  if (type) {
    params.set("type", type);
  }
  return `/api/og?${params.toString()}`;
}

/**
 * Generate metadata for a specific page.
 * Titles longer than 51 chars, or already containing the brand name,
 * are set as absolute to avoid the "Title | Reflet | Reflet" duplication.
 */
export function generatePageMetadata(options: {
  title: string;
  description: string;
  path?: string;
  keywords?: string[];
  noIndex?: boolean;
  ogImage?: string;
  type?: string;
}): Metadata {
  const {
    title,
    description,
    path = "",
    keywords = [],
    noIndex = false,
    ogImage,
    type,
  } = options;

  const url = `${BASE_URL}${path}`;
  const allKeywords = [...DEFAULT_KEYWORDS, ...keywords];
  const image =
    ogImage ?? buildOgImageUrl(title, description, type ?? undefined);

  // Use absolute title when it's long enough to overflow the template,
  // or when it already contains the brand name.
  const needsAbsoluteTitle =
    title.length > 51 || title.toLowerCase().includes("reflet");
  const titleValue = needsAbsoluteTitle
    ? { absolute: title }
    : { default: title, template: TITLE_TEMPLATE };

  return {
    alternates: {
      canonical: url,
    },
    description,
    keywords: allKeywords,
    openGraph: {
      description,
      images: [
        {
          alt: title,
          height: 630,
          type: "image/png",
          url: image,
          width: 1200,
        },
      ],
      locale: "en_US",
      siteName: SITE_NAME,
      title,
      type: "website",
      url,
    },
    robots: noIndex
      ? { follow: false, index: false }
      : { follow: true, index: true },
    title: titleValue,
    twitter: {
      card: "summary_large_image",
      description,
      images: [image],
      title,
    },
  };
}
