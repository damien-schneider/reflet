"use client";

import { useEffect, useEffectEvent } from "react";
import {
  billingPage,
  readBillingAddress,
} from "@/features/project/lib/billing-address";

/** Opens Stripe at once for somebody who picked Pro before they came here. */
export function useCheckoutOnArrival(
  orgSlug: string,
  upgrade: (isYearly: boolean) => void
) {
  const start = useEffectEvent(() => {
    const { checkout, isYearly } = readBillingAddress(
      new URLSearchParams(window.location.search)
    );
    if (checkout !== "start") {
      return;
    }
    // Out of the address first: Back from Stripe lands here and stays here.
    window.history.replaceState(
      null,
      "",
      `/dashboard/${orgSlug}/${billingPage({ isYearly })}`
    );
    upgrade(isYearly);
  });

  useEffect(() => start(), []);
}
