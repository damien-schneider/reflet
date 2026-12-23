"use client";

import { useEffect, useEffectEvent } from "react";
import { useProjectContext } from "@/features/project/components/project-context";
import { useStripeLinks } from "@/features/project/hooks/use-stripe-links";
import {
  billingPage,
  readBillingAddress,
} from "@/features/project/lib/billing-address";

/** The way to pay for Pro. It opens at once for somebody who picked Pro on the site. */
export function useUpgrade(isYearly: boolean) {
  const { orgSlug } = useProjectContext();
  const { isOpening, upgrade } = useStripeLinks();
  const pay = () => upgrade(isYearly);

  const payOnArrival = useEffectEvent(() => {
    const arrival = readBillingAddress(
      new URLSearchParams(window.location.search)
    );
    if (arrival.checkout !== "start") {
      return;
    }
    // Out of the address first: Back from Stripe lands here and stays here.
    window.history.replaceState(
      null,
      "",
      `/dashboard/${orgSlug}/${billingPage({ isYearly })}`
    );
    pay();
  });

  useEffect(() => payOnArrival(), []);

  return { isOpening, pay };
}
