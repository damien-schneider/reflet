"use client";

import {
  Command,
  CommandEmpty,
  CommandInput,
  CommandItem,
  CommandList,
} from "@ctrl-ui/react/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@ctrl-ui/react/ui/popover";
import { Text } from "@ctrl-ui/react/ui/typography";
import { CheckIcon } from "@phosphor-icons/react";
import { api } from "@reflet/backend/convex/_generated/api";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { useQuery } from "convex/react";
import type { ReactElement, ReactNode } from "react";
import type {
  RequestWorkspace,
  WorkspaceTag,
} from "@/features/feedback/workspace/types";
import { TagMark } from "@/features/tags/tag-mark";

interface TagListProps {
  footer?: ReactNode;
  onToggle: (tag: WorkspaceTag, isOn: boolean) => void;
  selectedIds: ReadonlySet<Id<"tags">>;
  workspaceId: RequestWorkspace["id"];
}

function TagList({ footer, onToggle, selectedIds, workspaceId }: TagListProps) {
  const tags = useQuery(api.feedback.tags.list, {
    organizationId: workspaceId,
  });
  return (
    <Command
      chrome="embedded"
      filter={(_id, search, keywords = []) =>
        keywords.some((word) =>
          word.toLowerCase().includes(search.trim().toLowerCase())
        )
          ? 1
          : 0
      }
      label="Find a tag"
    >
      <CommandInput placeholder="Find a tag" />
      <CommandList aria-multiselectable>
        <CommandEmpty>
          <Text size="label" tone="muted">
            {tags?.length === 0 ? "No tags yet." : "No tag has that name."}
          </Text>
        </CommandEmpty>
        {(tags ?? []).map((tag) => {
          const isOn = selectedIds.has(tag._id);
          return (
            <CommandItem
              data-checked={isOn}
              key={tag._id}
              keywords={[tag.name]}
              onSelect={() => onToggle(tag, !isOn)}
              value={tag._id}
            >
              <Text as="span" className="min-w-0 flex-1" size="label">
                <TagMark tag={tag} />
              </Text>
              {isOn ? (
                <>
                  <span className="sr-only">Selected</span>
                  <CheckIcon aria-hidden="true" />
                </>
              ) : null}
            </CommandItem>
          );
        })}
      </CommandList>
      {footer ? (
        <div className="border-line border-t p-1.5">{footer}</div>
      ) : null}
    </Command>
  );
}

interface TagMenuProps extends TagListProps {
  align?: "center" | "end" | "start";
  /** The button that opens the menu. */
  children: ReactElement;
}

/** Any number of tags. It stays open, because people rarely pick just one. */
export function TagMenu({ align = "start", children, ...list }: TagMenuProps) {
  return (
    <Popover>
      <PopoverTrigger render={children} />
      <PopoverContent
        align={align}
        aria-label="Choose tags"
        className="w-70"
        padding="none"
      >
        <TagList {...list} />
      </PopoverContent>
    </Popover>
  );
}
