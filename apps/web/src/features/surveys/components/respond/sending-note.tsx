import { Text } from "@ctrl-ui/react/ui/typography";
import { useEffect, useState } from "react";
import { useIsOnline } from "@/hooks/use-is-online";

/** An answer normally arrives long before this. */
const LATE_MS = 2000;

function LateNote() {
  const [isLate, setIsLate] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setIsLate(true), LATE_MS);
    return () => clearTimeout(timer);
  }, []);
  return isLate ? "Still sending. Keep this page open." : null;
}

/** Why the button waits. The answer goes out by itself once it can. */
export function SendingNote({ isSending }: { isSending: boolean }) {
  const isOnline = useIsOnline();
  return (
    <Text as="p" className="not-empty:mb-3" role="status" tone="muted">
      {isSending && !isOnline
        ? "You’re offline. Your answer is sent when you’re back."
        : null}
      {isSending && isOnline ? <LateNote /> : null}
    </Text>
  );
}
