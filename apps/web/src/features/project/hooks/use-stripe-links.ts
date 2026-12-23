"use client";

import { toast } from "@ctrl-ui/react/ui/toast";
import { api } from "@reflet/backend/convex/_generated/api";
import { useAction } from "convex/react";
import { useEffect, useState } from "react";
import { useProjectContext } from "@/features/project/components/project-context";
import { billingPage } from "@/features/project/lib/billing-address";
import { useLeaveSignal } from "@/hooks/use-leave-signal";
import { capture } from "@/lib/analytics";
import { convexErrorMessage } from "@/lib/convex-error-message";

const FAILURE = "Couldn’t open Stripe. Try again.";

/** Sends the owner to Stripe, to pay or to change what they pay. */
export function useStripeLinks() {
  const { organizationId, orgSlug } = useProjectContext();
  const createCheckout = useAction(api.billing.actions.createCheckoutSession);
  const createPortal = useAction(
    api.billing.actions.createCustomerPortalSession
  );
  const leaveSignal = useLeaveSignal();
  const [isOpening, setIsOpening] = useState(false);

  // Back from Stripe can show the page as it was left, with a busy button.
  useEffect(() => {
    const handleShow = ({ persisted }: PageTransitionEvent) => {
      if (persisted) {
        setIsOpening(false);
      }
    };
    window.addEventListener("pageshow", handleShow);
    return () => window.removeEventListener("pageshow", handleShow);
  }, []);

  const open = async (getPage: () => Promise<{ url?: string | null }>) => {
    const signal = leaveSignal();
    setIsOpening(true);
    try {
      const { url } = await getPage();
      if (signal.aborted) {
        return;
      }
      if (url) {
        window.location.assign(url);
        return;
      }
      toast.error(FAILURE);
    } catch (error) {
      toast.error(convexErrorMessage(error, FAILURE));
    }
    setIsOpening(false);
  };

  const backTo = (page: string) =>
    `${window.location.origin}/dashboard/${orgSlug}/${page}`;

  return {
    isOpening,
    manage: () =>
      open(() =>
        createPortal({ organizationId, returnUrl: backTo("project/billing") })
      ),
    upgrade: (isYearly: boolean) => {
      capture("plan_upgrade_clicked", {
        interval: isYearly ? "yearly" : "monthly",
        plan: "pro",
      });
      return open(() =>
        createCheckout({
          cancelUrl: backTo(billingPage({ isYearly })),
          organizationId,
          priceKey: isYearly ? "proYearly" : "proMonthly",
          successUrl: backTo(billingPage({ checkout: "success" })),
        })
      );
    },
  };
}
