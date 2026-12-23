import { TextLink } from "@ctrl-ui/react/ui/typography";
import { linkify } from "@/features/support/lib/linkify";

/** What somebody wrote, line by line, with its web addresses as links. */
export function MessageText({ body }: { body: string }) {
  return (
    <span className="whitespace-pre-wrap">
      {linkify(body).map((part) =>
        part.href ? (
          <TextLink
            href={part.href}
            key={part.start}
            rel="noopener noreferrer nofollow"
            target="_blank"
          >
            {part.text}
          </TextLink>
        ) : (
          part.text
        )
      )}
    </span>
  );
}
