export const EVENT_OPTIONS = [
  {
    hint: "A request is approved and visible.",
    label: "New request",
    value: "feedback.created",
  },
  {
    hint: "A request moves to another stage.",
    label: "Stage change",
    value: "feedback.status_changed",
  },
  {
    hint: "A GitHub issue is created or linked.",
    label: "GitHub issue",
    value: "feedback.github_issue_created",
  },
  {
    hint: "Someone finishes a survey.",
    label: "Survey answer",
    value: "survey.response.completed",
  },
] as const;

export type WebhookEvent = (typeof EVENT_OPTIONS)[number]["value"];

const TEST_EVENT = "ping";

export const ALL_EVENTS: WebhookEvent[] = EVENT_OPTIONS.map(
  (option) => option.value
);

export const eventLabel = (event: string): string =>
  event === TEST_EVENT
    ? "Test event"
    : (EVENT_OPTIONS.find((option) => option.value === event)?.label ?? event);

/** "Every event", or their names: "New request, Stage change". */
export const summarizeEvents = (events: readonly WebhookEvent[]): string =>
  events.length === EVENT_OPTIONS.length
    ? "Every event"
    : events.map(eventLabel).join(", ");
