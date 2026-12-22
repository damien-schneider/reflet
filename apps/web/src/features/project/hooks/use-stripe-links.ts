"use client";

import { toast } from "@ctrl-ui/react/ui/toast";
import { api } from "@reflet/backend/convex/_generated/api";
import { useAction } from "convex/react";
import { useState } from "react";
import { useProjectContext } from "@/features/project/components/project-context";
import { capture } from "@/lib/analytics";
import { convexErrorMessage } from "@/lib/convex-error-message";

const FAILURE = "Couldn’t open Stripe. Try again.";

/** Stripe sends people back here before its webhook has changed the plan. */
export const CHECKOUT_PARAM = "checkout";

type StripePage = "checkout" | "portal";

/** Sends the owner to Stripe, to pay or to change what they pay. */
export function useStripeLinks() {
  const { organizationId, orgSlug } = useProjectContext();
  const createCheckout = useAction(api.billing.actions.createCheckoutSession);
  const createPortal = useAction(
    api.billing.actions.createCustomerPortalSession
  );
  const [opening, setOpening] = useState<StripePage | null>(null);

  const open = async (
    page: StripePage,
    getPage: (here: string) => Promise<{ url?: string | null }>
  ) => {
    setOpening(page);
    try {
      const { url } = await getPage(
        `${window.location.origin}/dashboard/${orgSlug}/project/billing`
      );
      if (url) {
        window.location.assign(url);
        return;
      }
      toast.error(FAILURE);
    } catch (error) {
      toast.error(convexErrorMessage(error, FAILURE));
    }
    setOpening(null);
  };

  return {
    manage: () =>
      open("portal", (returnUrl) =>
        createPortal({ organizationId, returnUrl })
      ),
    opening,
    upgrade: (isYearly: boolean) => {
      capture("plan_upgrade_clicked", {
        interval: isYearly ? "yearly" : "monthly",
        plan: "pro",
      });
      return open("checkout", (here) =>
        createCheckout({
          cancelUrl: here,
          organizationId,
          priceKey: isYearly ? "proYearly" : "proMonthly",
          successUrl: `${here}?${CHECKOUT_PARAM}=success`,
        })
      );
    },
  };
}
