"use client";

import { env } from "@reflet/env/web";
import { useSetAtom } from "jotai";
import { useTheme } from "next-themes";
import { useEffect } from "react";
import { RefletFeedback as FeedbackWidget } from "reflet-sdk/feedback";
import type { FeedbackTrigger } from "@/features/dashboard/store/feedback-trigger";
import { feedbackTriggerAtom } from "@/features/dashboard/store/feedback-trigger";
import { authClient } from "@/lib/auth-client";

/** The widget opens from a menu that is gone by then, so it hands its trigger on. */
function ShareTrigger({ trigger }: { trigger: FeedbackTrigger }) {
  const setTrigger = useSetAtom(feedbackTriggerAtom);
  useEffect(() => {
    setTrigger(trigger);
    return () => setTrigger(null);
  }, [setTrigger, trigger]);
  return null;
}

/** Reflet's own widget, on Reflet's own dashboard. */
export function RefletFeedback() {
  const { data: session } = authClient.useSession();
  const { resolvedTheme } = useTheme();

  return (
    <FeedbackWidget
      publicKey={env.NEXT_PUBLIC_REFLET_PUBLIC_KEY}
      renderTrigger={(trigger) => <ShareTrigger trigger={trigger} />}
      theme={resolvedTheme === "dark" ? "dark" : "light"}
      user={
        session?.user && {
          email: session.user.email,
          id: session.user.id,
          name: session.user.name,
        }
      }
    />
  );
}
