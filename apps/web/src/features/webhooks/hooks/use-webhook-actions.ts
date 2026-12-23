"use client";

import { toast } from "@ctrl-ui/react/ui/toast";
import { api } from "@reflet/backend/convex/_generated/api";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { useMutation } from "convex/react";
import { useState } from "react";
import { showUndoToast } from "@/components/state/undo-toast";
import type { WebhookEvent } from "@/features/webhooks/lib/webhook-events";
import type { Webhook } from "@/features/webhooks/lib/webhook-facts";
import { webhookName } from "@/features/webhooks/lib/webhook-facts";
import { convexErrorMessage } from "@/lib/convex-error-message";

export interface WebhookInput {
  description: string;
  events: WebhookEvent[];
  url: string;
}

interface FreshSecret {
  name: string;
  secret: string;
  webhookId: Webhook["_id"];
}

const reportFailure = (error: unknown, fallback: string) =>
  toast.error(convexErrorMessage(error, fallback));

export function useWebhookActions(organizationId: Id<"organizations">) {
  const createWebhook = useMutation(api.webhooks.mutations.create);
  const updateWebhook = useMutation(api.webhooks.mutations.update);
  const removeWebhook = useMutation(api.webhooks.mutations.remove);
  const sendTestEvent = useMutation(api.webhooks.mutations.sendTest);
  const redeliver = useMutation(api.webhooks.deliveries.redeliver);
  const [freshSecret, setFreshSecret] = useState<FreshSecret | null>(null);

  const create = async (input: WebhookInput) => {
    const { secret, webhookId } = await createWebhook({
      ...input,
      description: input.description || undefined,
      organizationId,
    });
    setFreshSecret({ name: webhookName(input), secret, webhookId });
  };

  const save = async (webhookId: Webhook["_id"], input: WebhookInput) => {
    await updateWebhook({ ...input, webhookId });
  };

  const setActive = async (webhook: Webhook, isActive: boolean) => {
    const name = webhookName(webhook);
    try {
      await updateWebhook({ isActive, webhookId: webhook._id });
      showUndoToast({
        message: isActive
          ? `${name} gets events again`
          : `${name} is off. Events that happen now are not sent later.`,
        onUndo: () =>
          updateWebhook({ isActive: !isActive, webhookId: webhook._id }),
      });
    } catch (error) {
      reportFailure(error, "Couldn’t change the webhook. Try again.");
    }
  };

  const remove = async (webhookId: Webhook["_id"]) => {
    try {
      await removeWebhook({ webhookId });
      toast.success("The webhook is deleted");
    } catch (error) {
      reportFailure(error, "Couldn’t delete the webhook. Try again.");
    }
  };

  const sendTest = async (webhookId: Webhook["_id"]) => {
    try {
      await sendTestEvent({ webhookId });
    } catch (error) {
      reportFailure(error, "Couldn’t send the test event. Try again.");
    }
  };

  const sendAgain = async (deliveryId: Id<"webhookDeliveries">) => {
    try {
      await redeliver({ deliveryId });
    } catch (error) {
      reportFailure(error, "Couldn’t send the event again. Try later.");
    }
  };

  return {
    create,
    dismissSecret: () => setFreshSecret(null),
    freshSecret,
    remove,
    save,
    sendAgain,
    sendTest,
    setActive,
  };
}

export type WebhookActions = ReturnType<typeof useWebhookActions>;
