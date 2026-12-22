export const SCRIPT_TAG = `<script
  src="https://www.reflet.app/widget/reflet-feedback.v1.js"
  data-public-key="fb_pub_xxx"
  defer
></script>`;

export const INLINE = `<div id="ideas"></div>
<script
  src="https://www.reflet.app/widget/reflet-feedback.v1.js"
  data-public-key="fb_pub_xxx"
  data-mode="inline"
  data-target-id="ideas"
  defer
></script>`;

export const SIGNED_IN = `<script>
  window.RefletFeedbackConfig = {
    publicKey: "fb_pub_xxx",
    userToken: "<token from your server>",
    loginUrl: "/login?next={url}"
  };
</script>
<script src="https://www.reflet.app/widget/reflet-feedback.v1.js" defer></script>`;

export const OPTIONS = [
  ["publicKey", "string, required", "Your public key."],
  [
    "mode",
    '"floating" | "inline" | "portal"',
    "`floating` (default) puts a button on the page. `inline` lives inside `targetId`. `portal` shows no button: open it from your code.",
  ],
  ["targetId", "string", "The id of the element that holds `inline`."],
  [
    "position",
    '"bottom-right" | "bottom-left"',
    "Defaults to your widget settings.",
  ],
  [
    "theme",
    '"light" | "dark" | "auto"',
    "Defaults to `light`. `auto` follows the visitor’s system.",
  ],
  [
    "primaryColor",
    "hex color",
    "Defaults to the color of your workspace. The text on it turns black or white, whichever reads better.",
  ],
  ["userToken", "string", "Made by your server. Votes and comments need it."],
  [
    "user",
    "{ id, email?, name?, avatar? }",
    "Names the author of a post, without proof. Not enough to vote.",
  ],
  [
    "loginUrl",
    "string",
    "Where people sign in on your site. `{url}` becomes the page they come back to.",
  ],
  [
    "features",
    "object",
    "`createFeedback`, `voting`, `comments` and `surveys` are on. `roadmap` and `changelog` follow your widget settings. Write `false` or `true` to decide here.",
  ],
] as const;

export const METHODS = `// Once the script has started.
const widget = window.__refletFeedbackWidgetInstance;

widget.open();
widget.open("changelog"); // or "list", "roadmap"
widget.close();
widget.destroy();

widget.track("checkout_completed");
const isShown = await widget.showSurvey("<survey id>");
widget.dismissSurvey();`;

export const CALLBACKS = [
  ["onOpen, onClose", "The panel opened or closed."],
  ["onFeedbackCreated", "Someone posted. You get `{ id, title }`."],
  ["onVote", "Someone voted. You get the request id, and `true` or `false`."],
] as const;

export const SURVEY_CALLBACKS = [
  ["onSurveyStart", "`{ surveyId, responseId, title }`"],
  ["onQuestionAnswer", "`{ surveyId, questionId, value }`"],
  ["onSurveyComplete", "`{ surveyId, responseId, endingId }`"],
  [
    "onSurveyDismiss",
    "`{ surveyId, responseId, answeredCount }`. `responseId` is `null` when nothing was answered.",
  ],
] as const;

export const REACT_BUTTON = `"use client";

import { FeedbackButton } from "reflet-sdk/react";

export function SendFeedback() {
  return <FeedbackButton publicKey="fb_pub_xxx" />;
}`;

export const REACT_DIALOG = `"use client";

import { useState } from "react";
import { FeedbackDialog } from "reflet-sdk/react";

export function SendFeedback() {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <>
      <button onClick={() => setIsOpen(true)} type="button">
        Send feedback
      </button>
      <FeedbackDialog
        onOpenChange={setIsOpen}
        open={isOpen}
        publicKey="fb_pub_xxx"
      />
    </>
  );
}`;
