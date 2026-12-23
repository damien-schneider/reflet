"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { Field, FieldDescription, FieldError } from "@ctrl-ui/react/ui/field";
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
import type { ChangeDraft } from "@/features/portal/ideas/composer/draft/use-idea-draft";
import { isModEnter } from "@/lib/mod-enter";
import type { IdeaDraft } from "@/store/portal-drafts";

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

interface ReplyAddressProps {
  draft: IdeaDraft;
  emailRef: Ref<HTMLInputElement>;
  onChange: ChangeDraft;
  problem: string | null;
  teamName: string;
}

function ReplyAddress({
  draft,
  emailRef,
  onChange,
  problem,
  teamName,
}: ReplyAddressProps) {
  return (
    <Field className="max-w-md" invalid={problem !== null}>
      <Input
        aria-label="Your email, optional"
        autoComplete="email"
        inputMode="email"
        maxLength={MAX_EMAIL_LENGTH}
        onChange={(event) => onChange({ email: event.currentTarget.value })}
        placeholder="Your email, optional"
        ref={emailRef}
        type="email"
        value={draft.email}
      />
      {problem ? (
        <FieldError match>{problem}</FieldError>
      ) : (
        <FieldDescription>
          So the {teamName} team can write to you about it. Only they see it.
        </FieldDescription>
      )}
    </Field>
  );
}

interface IdeaDetailsProps
  extends Pick<ReplyAddressProps, "draft" | "onChange"> {
  detailsRef: Ref<HTMLTextAreaElement>;
  /** Only somebody without an account has to say where to write to. */
  email: Pick<ReplyAddressProps, "emailRef" | "problem" | "teamName"> | null;
  /** Null without an account: a file needs somebody it belongs to. */
  images: { isUploading: boolean; onFiles: (files: File[]) => void } | null;
  onSend: () => void;
}

function Images({
  draft,
  images,
  onChange,
}: Pick<IdeaDetailsProps, "draft" | "images" | "onChange">) {
  const room = MAX_IMAGES - draft.files.length;
  return (
    <>
      <AttachmentList
        attachments={draft.files.map((url, index) => ({
          contentType: "image/png",
          filename: `Image ${index + 1}`,
          url,
        }))}
        onRemove={({ url }) =>
          onChange({ files: draft.files.filter((file) => file !== url) })
        }
      />
      {images && room > 0 ? (
        <AddImages
          isUploading={images.isUploading}
          onFiles={(files) => images.onFiles(files.slice(0, room))}
        />
      ) : null}
      {images && room <= 0 ? (
        <Text as="p" size="label" tone="muted">
          That’s {MAX_IMAGES} images, the most an idea can carry.
        </Text>
      ) : null}
    </>
  );
}

/** Opens under the title once there is one: why, a picture, where to write to. */
export function IdeaDetails({
  detailsRef,
  draft,
  email,
  images,
  onChange,
  onSend,
}: IdeaDetailsProps) {
  return (
    <div className="flex flex-col items-start gap-3 px-4 pb-3">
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
      <Images draft={draft} images={images} onChange={onChange} />
      {email ? (
        <ReplyAddress draft={draft} onChange={onChange} {...email} />
      ) : null}
    </div>
  );
}
