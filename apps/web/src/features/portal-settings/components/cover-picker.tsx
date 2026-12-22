"use client";

import { cn } from "@ctrl-ui/react/lib/cn";
import { Spinner } from "@ctrl-ui/react/ui/spinner";
import { Text } from "@ctrl-ui/react/ui/typography";
import { Check, UploadSimple } from "@phosphor-icons/react";
import { useId, useState } from "react";
import { useImageUpload } from "@/components/ui/tiptap/media/use-image-upload";
import { useFilePicker } from "@/components/ui/use-file-picker";
import { COVER_CLASS } from "@/features/portal-settings/lib/portal-look";
import type { PortalValues } from "@/features/portal-settings/lib/portal-values";

const COVER_TYPES = "image/png,image/jpeg,image/webp,image/avif";

const COVERS = [
  { label: "No cover", value: "none" },
  { label: "Grey cover", value: "pill" },
  { label: "Cream cover", value: "cream" },
  { label: "Image", value: "image" },
] as const;

const EMPTY_TILE = "bg-card border-input border border-dashed";

type Cover = (typeof COVERS)[number];

function CoverTile({
  cover,
  imageUrl,
  isUploading,
  ...input
}: {
  cover: Cover;
  imageUrl: string | null;
  isUploading: boolean;
} & React.ComponentProps<"input">) {
  const needsImage = cover.value === "image" && !imageUrl;
  return (
    <label
      className={cn(
        "relative flex h-14.5 flex-1 cursor-pointer items-center justify-center rounded-xl",
        "has-focus-visible:outline-ring has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-disabled:cursor-default",
        cover.value === "none" ? EMPTY_TILE : COVER_CLASS[cover.value]
      )}
      style={
        cover.value === "image" && imageUrl
          ? { backgroundImage: `url(${JSON.stringify(imageUrl)})` }
          : undefined
      }
    >
      <input
        aria-label={needsImage ? "Upload an image" : cover.label}
        className="sr-only"
        type="radio"
        value={cover.value}
        {...input}
      />
      {isUploading ? <Spinner size="sm" /> : null}
      {needsImage && !isUploading ? (
        <UploadSimple
          aria-hidden="true"
          className="text-muted-foreground size-4.5"
        />
      ) : null}
      {input.checked && !isUploading ? (
        <span
          aria-hidden="true"
          className="bg-card text-foreground flex size-6 items-center justify-center rounded-full"
        >
          <Check className="size-3.5" />
        </span>
      ) : null}
    </label>
  );
}

interface CoverPickerProps {
  disabled: boolean;
  onEdit: (edits: Partial<PortalValues>) => void;
  values: Pick<PortalValues, "cover" | "coverUrl">;
}

/** What lies behind the header: nothing, a tint or your own image. */
export function CoverPicker({ disabled, onEdit, values }: CoverPickerProps) {
  const name = useId();
  const [error, setError] = useState<string>();
  const { isUploading, uploadFile } = useImageUpload({
    onError: (uploadError) => setError(uploadError.message),
  });
  const picker = useFilePicker({
    accept: COVER_TYPES,
    label: "Cover file",
    onFile: async (file) => {
      setError(undefined);
      const image = await uploadFile(file);
      if (image) {
        onEdit({
          cover: "image",
          coverStorageId: image.storageId,
          coverUrl: image.url,
        });
      }
    },
  });

  const handleChoose = (cover: Cover["value"]) => {
    if (cover === "image" && !values.coverUrl) {
      picker.open();
      return;
    }
    onEdit({ cover });
  };

  return (
    <fieldset className="flex flex-col gap-2" disabled={disabled}>
      <legend className="contents">
        <Text weight="medium">Cover</Text>
      </legend>
      <div className="flex gap-2.5">
        {COVERS.map((cover) => (
          <CoverTile
            checked={values.cover === cover.value}
            cover={cover}
            imageUrl={values.coverUrl}
            isUploading={cover.value === "image" && isUploading}
            key={cover.value}
            name={name}
            onChange={() => handleChoose(cover.value)}
            onClick={() => {
              if (cover.value === "image" && values.cover === "image") {
                picker.open();
              }
            }}
          />
        ))}
      </div>
      {picker.input}
      {error ? (
        <Text as="p" role="alert" size="label" tone="danger">
          {error}
        </Text>
      ) : null}
    </fieldset>
  );
}
