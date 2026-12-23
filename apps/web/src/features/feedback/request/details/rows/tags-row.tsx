"use client";

import { useChangeTags } from "@/features/feedback/actions/use-change-tags";
import { TagMenu } from "@/features/feedback/properties/tag-menu";
import {
  DetailRow,
  ValueButton,
} from "@/features/feedback/request/details/detail-row";
import type {
  RequestDetail,
  RequestWorkspace,
} from "@/features/feedback/workspace/types";
import { TagMark } from "@/features/tags/tag-mark";

interface TagsRowProps {
  request: RequestDetail;
  workspace: RequestWorkspace;
}

function Tags({ tags }: Pick<RequestDetail, "tags">) {
  return (
    <span className="flex flex-wrap gap-x-3 gap-y-0.5">
      {tags.map((tag) => (
        <span key={tag._id}>
          <TagMark tag={tag} />
          {tag.appliedByAi ? (
            <span className="sr-only">, added by Reflet</span>
          ) : null}
        </span>
      ))}
    </span>
  );
}

export function TagsRow({ request, workspace }: TagsRowProps) {
  const changeTags = useChangeTags();
  const { tags } = request;
  const isEmpty = tags.length === 0;
  const text = isEmpty ? "None" : tags.map(({ name }) => name).join(", ");
  if (!workspace.isAdmin) {
    return (
      <DetailRow label="Tags">
        {isEmpty ? text : <Tags tags={tags} />}
      </DetailRow>
    );
  }
  return (
    <DetailRow label="Tags">
      <TagMenu
        onToggle={(tag, isOn) => changeTags([request], tag, isOn)}
        selectedIds={new Set(tags.map(({ _id }) => _id))}
        workspaceId={workspace.id}
      >
        <ValueButton isEmpty={isEmpty} name="Tags" valueText={text}>
          {isEmpty ? undefined : <Tags tags={tags} />}
        </ValueButton>
      </TagMenu>
    </DetailRow>
  );
}
