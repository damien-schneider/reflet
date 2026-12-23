"use client";

import { useState, useSyncExternalStore } from "react";

const noUrl = () => null;

const urlOf = (file: File | undefined) => {
  let url: string | null = null;
  return {
    read: () => url,
    subscribe: (onChange: () => void) => {
      if (!file) {
        return () => undefined;
      }
      const opened = URL.createObjectURL(file);
      url = opened;
      onChange();
      return () => {
        URL.revokeObjectURL(opened);
        url = null;
      };
    },
  };
};

/**
 * The address of a file on this device. It opens the file for anybody at this
 * browser, so it ends with what shows it. Null before that is on screen.
 */
export function useFileUrl(file: File | undefined): string | null {
  const [source] = useState(() => urlOf(file));
  return useSyncExternalStore(source.subscribe, source.read, noUrl);
}
