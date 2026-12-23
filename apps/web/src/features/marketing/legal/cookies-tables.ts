/** Name, purpose, and for how long. */
type StoredItem = readonly [string, string, string];

const UNTIL_CLEARED = "Until you clear the data of this site";
const UNTIL_TAB_CLOSES = "Until you close the tab or sign out";

/** Named as our server sets them. */
export const ESSENTIAL_COOKIES: readonly StoredItem[] = [
  [
    "better-auth.session_token",
    "Keeps you logged in to your account",
    "30 days, renewed while you use the app",
  ],
  [
    "better-auth.convex_jwt",
    "Proves your login to our database while you use the app",
    "15 minutes, renewed while you are logged in",
  ],
  [
    "better-auth.state",
    "Makes sure that a login with Google or GitHub ends in the browser that started it",
    "5 minutes, removed when you come back",
  ],
  [
    "github_connect_context",
    "Remembers which workspace you are connecting to GitHub",
    "1 hour, removed when the connection is made",
  ],
];

export const ANALYTICS_SERVICES: readonly StoredItem[] = [
  [
    "PostHog",
    "Product analytics and session replay, with form inputs masked",
    "Runs only after you allow analytics. Sets a ph_…_posthog cookie for 1 year, and keeps entries that start with ph_ in the storage of your browser",
  ],
  [
    "Umami",
    "Page view counts",
    "No personal data collected, no cookies stored",
  ],
];

/** In local storage, and in session storage where the tab is the limit. */
export const BROWSER_STORAGE: readonly StoredItem[] = [
  ["Cookie choice", "Whether you allowed analytics cookies", UNTIL_CLEARED],
  ["Theme preference", "Your light or dark mode selection", UNTIL_CLEARED],
  [
    "Last workspace",
    "The workspace you opened last and the account it belongs to, so Reflet opens it again",
    UNTIL_CLEARED,
  ],
  [
    "Keyboard shortcuts",
    "Whether you switched the single-key shortcuts off",
    UNTIL_CLEARED,
  ],
  [
    "Documentation",
    "The framework and package manager you picked for code examples",
    UNTIL_CLEARED,
  ],
  [
    "Emoji list",
    "The names of all emoji, once you opened the emoji picker",
    UNTIL_CLEARED,
  ],
  [
    "Login notice",
    "The time of your last logout or account change, so that other open tabs follow",
    UNTIL_CLEARED,
  ],
  [
    "Support conversation",
    "A key that lets you read your own conversation on a support page without an account, and the email address you gave there",
    UNTIL_CLEARED,
  ],
  [
    "Interrupted action",
    "A vote, a follow or a comment you started before signing in, so it goes out once you are in",
    "One hour at most. Removed as soon as it is done or you close the sign-in",
  ],
  [
    "Unsent text",
    "What you started and have not sent or saved: replies, notes, emails, requests and changes to them, ideas with the email address you typed, comments, support messages, survey answers and status updates",
    `${UNTIL_TAB_CLOSES}, or until it is sent or saved`,
  ],
  [
    "Place in the list",
    "The search, the filters and the order of the list you came from, so you can go back to it",
    UNTIL_TAB_CLOSES,
  ],
];

/** On the site of a customer, by our scripts and our SDK. */
export const WIDGET_STORAGE: readonly StoredItem[] = [
  [
    "Visitor ID",
    "Random identifiers that keep a conversation and survey answers together without an account",
    UNTIL_CLEARED,
  ],
  ["Releases", "The time of the last release you read", UNTIL_CLEARED],
  [
    "Hidden button",
    "That you hid the feedback button",
    "For the number of days the site has set",
  ],
  [
    "Developer tools",
    "Only for the team of the site: their access to Reflet, where the tools are on the page, their notes, and recordings that are not sent yet",
    "The access until it runs out, a recording until it is sent, the rest until they clear the data of the site",
  ],
];
