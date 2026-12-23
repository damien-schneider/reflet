import type { Metadata } from "next";
import { SubscriptionPage } from "@/features/subscriptions/components/subscription-page";

export const metadata: Metadata = {
  robots: { follow: false, index: false },
  title: "Confirm your subscription",
};

export default function ConfirmSubscriptionPage() {
  return <SubscriptionPage action="confirm" />;
}
