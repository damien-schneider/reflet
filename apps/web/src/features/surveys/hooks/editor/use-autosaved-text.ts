import { useEffect, useRef, useState } from "react";

const SAVE_DELAY_MS = 600;

interface PendingSave {
  text: string;
  timer: ReturnType<typeof setTimeout>;
}

/**
 * Text that saves itself shortly after typing stops, on blur, and when the
 * field unmounts mid-edit. Shows the saved value whenever it isn't being edited.
 */
export function useAutosavedText(saved: string, save: (text: string) => void) {
  const [draft, setDraft] = useState<string | null>(null);
  const pending = useRef<PendingSave | null>(null);
  const saveRef = useRef(save);

  useEffect(() => {
    saveRef.current = save;
  });

  useEffect(
    () => () => {
      if (pending.current) {
        clearTimeout(pending.current.timer);
        saveRef.current(pending.current.text);
      }
    },
    []
  );

  const flush = () => {
    if (!pending.current) {
      return;
    }
    clearTimeout(pending.current.timer);
    const { text } = pending.current;
    pending.current = null;
    saveRef.current(text);
  };

  const onChange = (text: string) => {
    setDraft(text);
    if (pending.current) {
      clearTimeout(pending.current.timer);
    }
    pending.current =
      text === saved ? null : { text, timer: setTimeout(flush, SAVE_DELAY_MS) };
  };

  const onBlur = () => {
    flush();
    setDraft(null);
  };

  /** Hands over the text for a bigger change that saves it along. */
  const take = (): string => {
    if (pending.current) {
      clearTimeout(pending.current.timer);
      pending.current = null;
    }
    setDraft(null);
    return draft ?? saved;
  };

  return { onBlur, onChange, take, value: draft ?? saved };
}
