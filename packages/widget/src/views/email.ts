import type { Markup } from "@reflet/widget-core/dom/markup";
import { html } from "@reflet/widget-core/dom/markup";
import type { ChatState } from "../chat/state";

const renderForm = ({ email, emailStep }: ChatState): Markup => {
  const isSaving = emailStep === "saving";
  const hasFailed = emailStep === "failed";
  return html`<form class="email well" data-key="email" data-form="email" novalidate><label class="label" for="email">Get replies by email</label><p class="note" id="email-why">If you leave this page, we’ll send the reply there.</p><div class="composer"><input class="field" id="email" type="email" name="email" autocomplete="email" maxlength="254" placeholder="you@example.com" value="${email}" aria-describedby="email-why" ${hasFailed && html`aria-invalid="true" aria-errormessage="email-error"`} ${isSaving && "disabled"}><button class="button" type="submit" ${isSaving && "disabled"}>${isSaving ? "Saving" : "Save"}</button></div>${
    hasFailed &&
    html`<p class="error" id="email-error" role="alert">That address wasn’t saved. Check it and try again.</p>`
  }</form>`;
};

const renderAnswer = (text: string): Markup =>
  html`<p class="email well note" data-key="email-saved" role="status">${text} <button class="text-button" type="button" data-action="change-email">Change it</button></p>`;

/**
 * Asks for an address once there is something to reply to, and says exactly
 * what happens with it: an address nobody confirmed gets no replies.
 */
export const renderEmail = (state: ChatState): Markup | null => {
  switch (state.emailStep) {
    case "asking":
    case "failed":
    case "saving":
      return renderForm(state);
    case "confirming":
      return renderAnswer(
        `We sent an email to ${state.email}. Confirm it there, and replies go to it too.`
      );
    case "saved":
      return renderAnswer(`Replies go to ${state.email} too.`);
    default:
      return null;
  }
};
