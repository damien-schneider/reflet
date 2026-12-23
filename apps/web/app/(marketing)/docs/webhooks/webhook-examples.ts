export const WEBHOOK_EVENTS = [
  {
    cells: ["feedback.created", "A request is approved for your portal."],
    key: "created",
  },
  {
    cells: ["feedback.status_changed", "A request moves to another stage."],
    key: "stage",
  },
  {
    cells: [
      "feedback.github_issue_created",
      "A GitHub issue is created for a request, or linked to it.",
    ],
    key: "issue",
  },
  {
    cells: ["survey.response.completed", "Someone finishes a survey."],
    key: "survey",
  },
] as const;

export const WEBHOOK_HEADERS = [
  {
    cells: ["X-Reflet-Event", "The event, as in the list above."],
    key: "event",
  },
  {
    cells: [
      "X-Reflet-Delivery",
      "The delivery id, the same as `id` in the body. It stays the same when a delivery is retried.",
    ],
    key: "delivery",
  },
  {
    cells: [
      "X-Reflet-Signature",
      "`sha256=` and the HMAC-SHA256 of the body in lowercase hex, made with your signing secret.",
    ],
    key: "signature",
  },
  {
    cells: ["User-Agent", "`Reflet-Webhooks/1.0`"],
    key: "agent",
  },
] as const;

export const ENVELOPE = `{
  "id": "<delivery id>",
  "event": "feedback.status_changed",
  "createdAt": 1793000000000,
  "organizationId": "<workspace id>",
  "data": {
    "feedback": {
      "id": "<request id>",
      "title": "Export invoices",
      "status": "planned"
    }
  }
}`;

export const VERIFY = `import { createHmac, timingSafeEqual } from "node:crypto";

// Pass the raw bytes of the request, before any JSON parsing.
export function isFromReflet(body: Buffer, signature: string, secret: string) {
  const expected = Buffer.from(
    \`sha256=\${createHmac("sha256", secret).update(body).digest("hex")}\`
  );
  const received = Buffer.from(signature);
  return (
    received.length === expected.length && timingSafeEqual(received, expected)
  );
}`;
