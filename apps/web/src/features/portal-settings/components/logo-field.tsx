"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { Spinner } from "@ctrl-ui/react/ui/spinner";
import { UploadSimple } from "@phosphor-icons/react";
import { useState } from "react";
import { useImageUpload } from "@/components/ui/tiptap/media/use-image-upload";
import { useFilePicker } from "@/components/ui/use-file-picker";
import { OrgAvatar } from "@/features/organizations/components/org-avatar";
import { OptionRow } from "@/features/project/components/option-row";

const LOGO_TYPES = "image/png,image/jpeg,image/svg+xml,image/webp";
const MAX_LOGO_MB = 2;

interface LogoFieldProps {
  disabled: boolean;
  logo: string | null;
  onChange: (logo: string | null) => void;
  workspaceName: string;
}

export function LogoField({
  disabled,
  logo,
  onChange,
  workspaceName,
}: LogoFieldProps) {
  const [error, setError] = useState<string>();
  const { isUploading, uploadImage } = useImageUpload({
    onError: (uploadError) => setError(uploadError.message),
    onSuccess: onChange,
  });
  const picker = useFilePicker({
    accept: LOGO_TYPES,
    label: "Logo file",
    onFile: (file) => {
      if (file.size > MAX_LOGO_MB * 1024 * 1024) {
        setError(`Use an image up to ${MAX_LOGO_MB} MB.`);
        return;
      }
      setError(undefined);
      uploadImage(file);
    },
  });

  return (
    <OptionRow error={error} label="Logo">
      <OrgAvatar org={{ logo, name: workspaceName }} size="lg" />
      {disabled ? null : (
        <>
          {picker.input}
          {logo ? (
            <Button
              aria-label="Remove logo"
              onClick={() => onChange(null)}
              variant="ghost"
            >
              Remove
            </Button>
          ) : null}
          <Button
            aria-label={logo ? "Replace logo" : "Upload logo"}
            disabled={isUploading}
            focusableWhenDisabled
            onClick={picker.open}
            variant="surface"
          >
            {isUploading ? (
              <Spinner aria-hidden="true" size="xs" />
            ) : (
              <UploadSimple aria-hidden="true" />
            )}
            {logo ? "Replace" : "Upload"}
          </Button>
        </>
      )}
    </OptionRow>
  );
}
