import type { Metadata } from "next";
import { SubscriptionPage } from "@/features/subscriptions/components/subscription-page";

export const metadata: Metadata = {
  robots: { follow: false, index: false },
  title: "Unsubscribe",
};

export default function UnsubscribePage() {
  return <SubscriptionPage action="unsubscribe" />;
}
