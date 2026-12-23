"use client";

import { Input } from "@ctrl-ui/react/ui/input";
import { useRef } from "react";

interface FilePickerOptions {
  /** MIME types, separated by commas. */
  accept: string;
  label: string;
  onFile: (file: File) => void;
}

/** Any button can ask for a file: place `input` anywhere and call `open`. */
export function useFilePicker({ accept, label, onFile }: FilePickerOptions) {
  const inputRef = useRef<HTMLInputElement>(null);

  const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const [file] = Array.from(event.currentTarget.files ?? []);
    event.currentTarget.value = "";
    if (file) {
      onFile(file);
    }
  };

  return {
    input: (
      <Input
        accept={accept}
        aria-label={label}
        className="hidden"
        onChange={handleChange}
        ref={inputRef}
        tabIndex={-1}
        type="file"
      />
    ),
    open: () => inputRef.current?.click(),
  };
}
