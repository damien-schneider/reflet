import type { DocsPages } from "@/components/docs/catalogue/docs-page-entry";

export const REFERENCE_PAGES = {
  api: {
    href: "/docs/api",
    label: "REST API",
    sections: [
      { id: "base-url", label: "Make a request", terms: "curl base url host" },
      {
        id: "authentication",
        label: "Authentication",
        terms: "bearer X-User-Token origin allowed domains",
      },
      { id: "endpoints", label: "Public endpoints" },
      {
        id: "widget-config",
        label: "Widget settings",
        level: 3,
        terms: "GET /widget/config whoCanPost allowScreenshots",
      },
      {
        id: "read-feedback",
        label: "Read requests, roadmap and releases",
        level: 3,
        terms: "GET /feedback/list item comments roadmap changelog rss",
      },
      {
        id: "write-feedback",
        label: "Post requests and act as a user",
        level: 3,
        terms: "POST /feedback/create vote comment subscribe",
      },
      {
        id: "screenshots",
        label: "Attach a screenshot",
        level: 3,
        terms: "upload-url save",
      },
      {
        id: "surveys",
        label: "Show and answer a survey",
        level: 3,
        terms: "eligible respond start answer complete",
      },
      {
        id: "admin-api",
        label: "Admin endpoints",
        terms: "claim-next set-status release milestone tags members",
      },
      { id: "sdk-transports", label: "Member and recording endpoints" },
      { id: "webhooks", label: "Webhooks" },
      { id: "rate-limiting", label: "Rate limits", terms: "429" },
      { id: "errors", label: "Errors", terms: "400 401 403 404 429 500" },
    ],
    summary:
      "Read and write requests, roadmap, releases and surveys over HTTP. The API works on every plan, and every call needs a key.",
  },
  cli: {
    href: "/docs/cli",
    label: "CLI",
    sections: [
      { id: "connect", label: "Install and connect", terms: "reflet login" },
      { id: "widget", label: "Add the widget", terms: "reflet init" },
      {
        id: "workflow",
        label: "Teach your agent the workflow",
        terms: "skill agents claude cursor",
      },
      {
        id: "queue",
        label: "Work a request",
        terms: "claim next status github issue",
      },
      { id: "live", label: "Follow a live recording" },
      { id: "commands", label: "Every command" },
      { id: "environment", label: "Settings and failures", terms: "env exit" },
    ],
    summary:
      "Set up the widget, work the queue and hand recordings to a coding agent from your terminal. Installing a workflow does not start an agent.",
    title: "CLI and agents",
  },
  webhooks: {
    href: "/docs/webhooks",
    label: "Webhooks",
    sections: [
      { id: "create", label: "Create a webhook" },
      {
        id: "events",
        label: "Events",
        terms:
          "feedback.created feedback.status_changed feedback.github_issue_created survey.response.completed",
      },
      {
        id: "webhook-request",
        label: "What you receive",
        terms: "X-Reflet-Signature X-Reflet-Event X-Reflet-Delivery payload",
      },
      { id: "webhook-verify", label: "Check the signature", terms: "hmac" },
      {
        id: "retries",
        label: "Retries and failures",
        terms: "retry timeout disabled",
      },
    ],
    summary:
      "Reflet calls your server when a request arrives, changes stage or a survey is answered. Every call is signed.",
  },
} as const satisfies DocsPages;
