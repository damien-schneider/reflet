import type { FeedbackWidgetLabels } from "../../types";
import { CheckIcon, ImageIcon, MailIcon } from "../icons";
import type { WidgetState } from "../use-widget-state";
import { counted } from "./counted";

function sentAttachments(
  labels: FeedbackWidgetLabels,
  { screenshots, settings }: WidgetState
): string {
  if (!settings.allowScreenshots) {
    return "";
  }
  const elements = screenshots.filter(({ selection }) => selection).length;
  const pages = screenshots.length - elements;
  return [
    pages > 0 &&
      counted(pages, labels.screenshotCount, labels.screenshotsCount),
    elements > 0 &&
      counted(elements, labels.elementCount, labels.elementsCount),
  ]
    .filter(Boolean)
    .join(", ");
}

function replyLine(
  labels: FeedbackWidgetLabels,
  { contactEmail, isAnonymous, settings }: WidgetState
): string | null {
  if (contactEmail) {
    return labels.contactLine
      .replace("{name}", settings.workspace?.name ?? labels.contactTeam)
      .replace("{email}", contactEmail);
  }
  return isAnonymous ? labels.noContactLine : null;
}

/** What arrived, and how the team can come back to it. It stays until the reporter closes it. */
export function SentStep({
  onClose,
  state,
}: {
  onClose: () => void;
  state: WidgetState;
}) {
  const { labels } = state.settings;
  const attachments = sentAttachments(labels, state);
  const reply = replyLine(labels, state);
  return (
    <>
      <div className="moment">
        <span className="moment-mark">
          <CheckIcon size={22} />
        </span>
        <h3>{labels.successTitle}</h3>
        <p>{labels.successMessage}</p>
      </div>
      {(attachments || reply) && (
        <ul className="facts">
          {attachments && (
            <li>
              <ImageIcon />
              <span>{attachments}</span>
            </li>
          )}
          {reply && (
            <li>
              <MailIcon />
              <span>{reply}</span>
            </li>
          )}
        </ul>
      )}
      <button className="button wide" onClick={onClose} type="button">
        {labels.close}
      </button>
    </>
  );
}
