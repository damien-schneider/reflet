"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { Text } from "@ctrl-ui/react/ui/typography";
import { TagIcon } from "@phosphor-icons/react";
import { categoryIsPublic } from "@reflet/backend/convex/feedback/categories/audience";
import { VisibilityMark } from "@/components/request/visibility-mark";
import { EmptyState } from "@/components/state/empty-state";
import type { EditableTag } from "@/features/tags/tag-draft";
import { TagMark } from "@/features/tags/tag-mark";

interface TagRowProps {
  /** Only admins change tags; everybody else reads them. */
  onEdit?: (tag: EditableTag) => void;
  tag: EditableTag;
}

function TagRowText({ tag }: Pick<TagRowProps, "tag">) {
  return (
    <span className="flex min-w-0 flex-1 flex-col items-start text-start">
      <span className="flex max-w-full min-w-0 items-center gap-2">
        <Text as="span" className="min-w-0" size="label" weight="medium">
          <TagMark tag={tag} />
        </Text>
        {categoryIsPublic(tag) ? null : (
          <VisibilityMark showLabel={false} visibility="team_only" />
        )}
      </span>
      {tag.description ? (
        <Text
          as="span"
          className="line-clamp-2 whitespace-normal"
          size="label"
          tone="muted"
          weight="normal"
        >
          {tag.description}
        </Text>
      ) : null}
    </span>
  );
}

function TagRow({ onEdit, tag }: TagRowProps) {
  return (
    <li className="hover:bg-hover flex min-h-10 items-center gap-3 rounded-md px-2.5 py-1.5 transition-colors duration-(--duration-fast)">
      <TagRowText tag={tag} />
      {onEdit ? (
        <Button
          aria-label={`Edit ${tag.name}`}
          onClick={() => onEdit(tag)}
          size="xs"
          variant="ghost"
        >
          Edit
        </Button>
      ) : null}
    </li>
  );
}

interface TagListProps {
  onEdit?: (tag: EditableTag) => void;
  tags: readonly EditableTag[];
}

export function TagList({ onEdit, tags }: TagListProps) {
  if (tags.length === 0) {
    return (
      <EmptyState
        description="A tag says what a request is about, such as Bug or Billing."
        icon={<TagIcon aria-hidden="true" />}
        title="No tags yet"
      />
    );
  }
  return (
    <ul aria-label="Tags" className="-mx-2.5 flex flex-col gap-0.5">
      {tags.map((tag) => (
        <TagRow key={tag._id} onEdit={onEdit} tag={tag} />
      ))}
    </ul>
  );
}
