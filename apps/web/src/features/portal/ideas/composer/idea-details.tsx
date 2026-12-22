"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { Input } from "@ctrl-ui/react/ui/input";
import { Spinner } from "@ctrl-ui/react/ui/spinner";
import { Textarea } from "@ctrl-ui/react/ui/textarea";
import { Text } from "@ctrl-ui/react/ui/typography";
import { ImageIcon } from "@phosphor-icons/react";
import {
  MAX_DESCRIPTION_LENGTH,
  MAX_EMAIL_LENGTH,
} from "@reflet/backend/convex/shared/constants";
import type { Ref } from "react";
import { useRef } from "react";
import { AttachmentList } from "@/components/message/attachment-list";
import { BARE_FIELD } from "@/features/portal/ideas/composer/bare-field";
import type { ChangeDraft } from "@/features/portal/ideas/composer/use-idea-draft";
import { isModEnter } from "@/lib/mod-enter";
import type { IdeaDraft } from "@/store/portal";

const MAX_IMAGES = 5;
const PICTURES = "image/png,image/jpeg,image/gif,image/webp";

function AddImages({
  isUploading,
  onFiles,
}: {
  isUploading: boolean;
  onFiles: (files: File[]) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  return (
    <>
      <Input
        accept={PICTURES}
        aria-label="Choose images"
        className="hidden"
        multiple
        onChange={(event) => {
          const files = Array.from(event.currentTarget.files ?? []);
          event.currentTarget.value = "";
          onFiles(files);
        }}
        ref={inputRef}
        type="file"
      />
      <Button
        aria-busy={isUploading || undefined}
        className="-ms-2.5 pointer-coarse:min-h-11"
        disabled={isUploading}
        focusableWhenDisabled
        onClick={() => inputRef.current?.click()}
        variant="ghost"
      >
        {isUploading ? (
          <Spinner label="" size="sm" />
        ) : (
          <ImageIcon aria-hidden="true" />
        )}
        {isUploading ? "Adding…" : "Add images"}
      </Button>
    </>
  );
}

interface IdeaDetailsProps {
  /** Only somebody without an account has to say where to write to. */
  asksForEmail: boolean;
  detailsRef: Ref<HTMLTextAreaElement>;
  draft: IdeaDraft;
  isUploading: boolean;
  onChange: ChangeDraft;
  onFiles: (files: File[]) => void;
  onSend: () => void;
  teamName: string;
}

function ReplyAddress({
  draft,
  onChange,
  teamName,
}: Pick<IdeaDetailsProps, "draft" | "onChange" | "teamName">) {
  return (
    <div className="flex min-w-0 flex-1 basis-72 items-center gap-2">
      <Input
        aria-label="Your email, optional"
        autoComplete="email"
        className="min-w-0 flex-1"
        inputMode="email"
        maxLength={MAX_EMAIL_LENGTH}
        onChange={(event) => onChange({ email: event.currentTarget.value })}
        placeholder="Your email, optional"
        title={`Only the ${teamName} team sees it`}
        type="email"
        value={draft.email}
      />
    </div>
  );
}

/** Opens under the title once there is one: why, a picture, where to write to. */
export function IdeaDetails({
  asksForEmail,
  detailsRef,
  draft,
  isUploading,
  onChange,
  onFiles,
  onSend,
  teamName,
}: IdeaDetailsProps) {
  const pictures = draft.files.map((url, index) => ({
    contentType: "image/png",
    filename: `Image ${index + 1}`,
    url,
  }));
  return (
    <div className="flex flex-col gap-3 px-4 pb-3">
      <Textarea
        aria-label="Details, optional"
        className={`min-h-20 ${BARE_FIELD}`}
        data-focus-ring="none"
        maxLength={MAX_DESCRIPTION_LENGTH}
        onChange={(event) =>
          onChange({ description: event.currentTarget.value })
        }
        onKeyDown={(event) => {
          if (isModEnter(event)) {
            event.preventDefault();
            onSend();
          }
        }}
        placeholder="What are you trying to do, and what gets in the way?"
        ref={detailsRef}
        rows={3}
        value={draft.description}
      />
      <AttachmentList
        attachments={pictures}
        onRemove={({ url }) =>
          onChange({ files: draft.files.filter((file) => file !== url) })
        }
      />
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        {draft.files.length < MAX_IMAGES ? (
          <AddImages
            isUploading={isUploading}
            onFiles={(files) =>
              onFiles(files.slice(0, MAX_IMAGES - draft.files.length))
            }
          />
        ) : (
          <Text as="p" size="label" tone="muted">
            That’s {MAX_IMAGES} images, the most an idea can carry.
          </Text>
        )}
        {asksForEmail ? (
          <ReplyAddress draft={draft} onChange={onChange} teamName={teamName} />
        ) : null}
      </div>
    </div>
  );
}
