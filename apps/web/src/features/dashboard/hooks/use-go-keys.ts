import { useAtom, useAtomValue, useSetAtom } from "jotai";
import { useRouter } from "next/navigation";
import { useEffect, useEffectEvent } from "react";
import type { Section } from "@/features/dashboard/lib/navigation/sections";
import { isTyping } from "@/lib/typing-target";
import { goKeyArmedAtom, shortcutSheetOpenAtom } from "@/store/dashboard-atoms";
import { singleKeysAtom } from "@/store/page-shortcuts";

const ARMED_MS = 1500;
const GO_KEY = "g";
const HELP_KEY = "?";

const isPlain = ({ altKey, ctrlKey, isComposing, metaKey }: KeyboardEvent) =>
  !(altKey || ctrlKey || isComposing || metaKey);

/**
 * G and then a letter opens a section, "?" lists the keys. It listens before
 * the page does, so the second letter never closes a conversation on its way.
 */
export const useGoKeys = (sections: readonly Section[]): void => {
  const router = useRouter();
  const [isArmed, setIsArmed] = useAtom(goKeyArmedAtom);
  const setSheetOpen = useSetAtom(shortcutSheetOpenAtom);
  const hasSingleKeys = useAtomValue(singleKeysAtom);

  const goWith = (event: KeyboardEvent, key: string) => {
    setIsArmed(false);
    const section = sections.find(({ goKey }) => goKey === key);
    if (section) {
      event.preventDefault();
      event.stopImmediatePropagation();
      router.push(section.href);
    }
  };

  const handleKeyDown = useEffectEvent((event: KeyboardEvent) => {
    const isForUs = hasSingleKeys && isPlain(event) && !isTyping(event);
    if (!isForUs || event.key === "Shift") {
      return;
    }
    const key = event.key.toLowerCase();
    if (isArmed) {
      goWith(event, key);
      return;
    }
    if (key === GO_KEY && !event.repeat) {
      setIsArmed(true);
    }
    if (key === HELP_KEY) {
      event.preventDefault();
      setSheetOpen(true);
    }
  });

  useEffect(() => {
    const listen = (event: KeyboardEvent) => handleKeyDown(event);
    window.addEventListener("keydown", listen, { capture: true });
    return () =>
      window.removeEventListener("keydown", listen, { capture: true });
  }, []);

  useEffect(() => {
    if (!isArmed) {
      return;
    }
    const timer = window.setTimeout(() => setIsArmed(false), ARMED_MS);
    return () => window.clearTimeout(timer);
  }, [isArmed, setIsArmed]);
};
