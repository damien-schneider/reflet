import type { ReactNode } from "react";
import { MarketingPage } from "@/components/marketing/marketing-page";

export default function BlogLayout({ children }: { children: ReactNode }) {
  return <MarketingPage>{children}</MarketingPage>;
}
