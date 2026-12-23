const MARKS = ["`", "**", "~~"] as const;

/**
 * Text that is still being written ends in the middle of a mark. Closing it
 * keeps the bare asterisks from flashing by.
 */
export function closeMarks(text: string): string {
  const line = text.slice(text.lastIndexOf("\n") + 1);
  const open = MARKS.find((mark) => line.split(mark).length % 2 === 0);
  if (!open || line.startsWith("```")) {
    return text;
  }
  return line.endsWith(open)
    ? text.slice(0, -open.length).trimEnd()
    : `${text.trimEnd()}${open}`;
}
