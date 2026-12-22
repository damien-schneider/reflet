import type { DocsPages } from "@/components/docs/catalogue/docs-page-entry";

export const WIDGET_PAGES = {
  choose: {
    href: "/docs/widget",
    label: "Choose a widget",
    sections: [
      { id: "widgets", label: "Four widgets, one job each" },
      {
        id: "access",
        label: "Keys and access",
        terms: "fb_pub_ widget id public private",
      },
      {
        id: "settings",
        label: "Settings without a deploy",
        terms: "widget settings color position launcher config",
      },
    ],
    summary:
      "Collect reports, show your board, talk to visitors or announce releases. Each widget is one script tag or one React component.",
  },
  changelog: {
    href: "/docs/widget/changelog-widget",
    label: "Changelog",
    sections: [
      {
        id: "script-tag",
        label: "Add it to a page",
        terms: "reflet-changelog.v1.js data-mode data-position",
      },
      { id: "react", label: "React", terms: "ChangelogWidget" },
      { id: "configuration", label: "Options" },
      {
        id: "api",
        label: "Methods and callbacks",
        terms: "open close getUnreadCount markAllAsRead onUnreadCountChange",
      },
      { id: "features", label: "What counts as read, and limits" },
    ],
    summary:
      "Show published releases in a card, or in a panel your own button opens. What is unread belongs to the browser, not to a signed-in person.",
    title: "Changelog widget",
  },
  chat: {
    href: "/docs/widget/live-chat",
    label: "Live chat",
    sections: [
      {
        id: "embed",
        label: "Create and embed",
        terms: "reflet-widget.v1.js data-widget-id",
      },
      { id: "settings", label: "Set up the chat" },
      { id: "identity", label: "Who is writing, and what is stored" },
      { id: "limits", label: "Errors and limits", terms: "destroy open close" },
    ],
    summary:
      "A conversation between a visitor and your team, answered from the inbox. It uses a widget id, not the public key of the other widgets.",
  },
  feedbackBoard: {
    href: "/docs/widget/feedback-widget",
    label: "Feedback board",
    sections: [
      {
        id: "script-tag",
        label: "Add it to a page",
        terms: "reflet-feedback.v1.js data-public-key data-mode",
      },
      { id: "configuration", label: "Options" },
      {
        id: "user-identification",
        label: "Say who is signed in",
        terms: "user userToken identify",
      },
      { id: "api", label: "Methods and callbacks", terms: "open close toggle" },
      { id: "surveys", label: "Surveys" },
      {
        id: "react",
        label: "The React form",
        terms: "FeedbackButton FeedbackDialog",
      },
      { id: "limits", label: "Limits and privacy" },
    ],
    summary:
      "People read what others asked for, vote, and post their own request without leaving your site. Works on any stack.",
    title: "Feedback board widget",
  },
  feedbackCollector: {
    href: "/docs/widget/floating-feedback",
    label: "Feedback collector",
    sections: [
      { id: "install", label: "Install", terms: "npx reflet-cli init" },
      {
        id: "manual-setup",
        label: "Add the component",
        terms: "RefletFeedback next vite",
      },
      {
        id: "report-contents",
        label: "What a report contains",
        terms: "screenshot console element selector",
      },
      {
        id: "props",
        label: "Props and your own button",
        terms: "position theme hotkey metadata captureConsole enabled",
      },
      { id: "identified-users", label: "Say who is signed in" },
      { id: "devtools", label: "Tools for your team" },
      { id: "sessions", label: "Your team on a deployed site" },
      { id: "good-to-know", label: "Privacy and failures" },
    ],
    summary:
      "A small button in your React app. People write what they need, draw on a screenshot and point at the element they mean.",
  },
} as const satisfies DocsPages;
