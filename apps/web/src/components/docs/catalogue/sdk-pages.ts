import type { DocsPages } from "@/components/docs/catalogue/docs-page-entry";

export const SDK_PAGES = {
  client: {
    href: "/docs/sdk/client",
    label: "JavaScript client",
    sections: [
      {
        id: "reads",
        label: "Read requests and releases",
        terms: "getConfig list get getComments getRoadmap getChangelog",
      },
      {
        id: "writes",
        label: "Post and respond",
        terms: "create vote comment subscribe unsubscribe",
      },
      {
        id: "screenshots",
        label: "Attach a screenshot",
        terms: "getScreenshotUploadUrl saveScreenshot",
      },
      {
        id: "errors",
        label: "Handle errors",
        terms: "RefletError RefletAuthError RefletNotFoundError 401 403 429",
      },
    ],
    summary:
      "The Reflet class works in the browser and on a server. Every method returns a promise.",
  },
  desktopLive: {
    href: "/docs/sdk/desktop-live",
    label: "Desktop and Live",
    sections: [
      { id: "desktop", label: "Bridge desktop team tools" },
      { id: "renderer", label: "Connect the renderer" },
      { id: "live", label: "Connect an app to Live" },
      { id: "live-hub", label: "Use the Node Live hub" },
    ],
    summary:
      "These entry points run in Node processes with full access. Do not bundle them into a browser or a renderer.",
  },
  devtools: {
    href: "/docs/sdk/devtools",
    label: "Devtools and sessions",
    sections: [
      { id: "nextjs", label: "Connect Next.js", terms: "createDevtoolsRoute" },
      { id: "vite", label: "Connect Vite", terms: "refletDevtools plugin" },
      { id: "access", label: "Choose how your team signs in" },
      { id: "notes", label: "Take notes and open the source" },
      { id: "sessions", label: "Record and hand off a session" },
      { id: "troubleshooting", label: "When something does not connect" },
    ],
    summary:
      "Point at an element, open its source, leave a note or record a review. The tools live in the feedback collector and show up for your team only.",
  },
  hooks: {
    href: "/docs/sdk/react-hooks",
    label: "React hooks",
    sections: [
      { id: "provider", label: "Add the provider", terms: "RefletProvider" },
      {
        id: "queries",
        label: "Read data",
        terms:
          "useFeedbackList useFeedback useComments useRoadmap useChangelog useOrganizationConfig useUnreadChangelogCount",
      },
      {
        id: "mutations",
        label: "Write and refresh",
        terms: "useCreateFeedback useVote useAddComment useSubscription",
      },
      { id: "components", label: "Ready-made components" },
    ],
    summary:
      "Build your own interface with hooks from reflet-sdk/react. They need React and React DOM 18 or 19.",
  },
  installation: {
    href: "/docs/sdk/installation",
    label: "Installation and identity",
    sections: [
      { id: "install", label: "Install", terms: "npm pnpm yarn bun" },
      {
        id: "configuration",
        label: "Create a client",
        terms: "publicKey baseUrl user userToken",
      },
      {
        id: "user-signing",
        label: "Sign your users",
        terms: "signUser verifyUser reflet-sdk/server token identity",
      },
      {
        id: "identity-changes",
        label: "Change or clear who it is",
        terms: "setUser setUserToken sign out",
      },
    ],
    summary:
      "Use the public key in your app. Keep the secret key on your server, where it signs your users.",
  },
  overview: {
    href: "/docs/sdk",
    label: "Overview",
    sections: [
      { id: "quick-start", label: "Post your first request" },
      { id: "guides", label: "Pick what you need" },
      {
        id: "entry-points",
        label: "What each entry point holds",
        terms:
          "reflet-sdk/react reflet-sdk/server reflet-sdk/feedback reflet-sdk/surveys",
      },
    ],
    summary:
      "One npm package for the client, the React hooks and components, surveys and team tools. Import only the part you use.",
    title: "Reflet SDK",
  },
  surveys: {
    href: "/docs/sdk/surveys",
    label: "Surveys",
    sections: [
      {
        id: "setup",
        label: "Show a survey",
        terms: "RefletSurveys RefletProvider",
      },
      { id: "triggers", label: "Choose when it opens", terms: "track event" },
      { id: "targeting", label: "Who sees it, and how often" },
      {
        id: "custom-ui",
        label: "Draw it yourself",
        terms: "useSurveySession SurveyCard SurveySession",
      },
      { id: "javascript-client", label: "Call the response API" },
    ],
    summary:
      "Build a survey in Reflet, then show it in your app or draw its questions yourself.",
  },
} as const satisfies DocsPages;
