/** Files stay in the conversation; the email names them and links there. */
export const replyEmailBody = (reply: {
  attachmentNames: string[];
  body: string;
}): string => {
  const { attachmentNames, body } = reply;
  if (attachmentNames.length === 0) {
    return body;
  }
  const label = attachmentNames.length === 1 ? "File" : "Files";
  const files = `${label} in this reply: ${attachmentNames.join(", ")}. View the conversation to download.`;
  return body ? `${body}\n\n${files}` : files;
};
