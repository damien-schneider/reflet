import type { Metadata } from "next";
import { generatePageMetadata } from "@/lib/seo-config";
import DashboardLayoutClient from "./layout-client";

export const metadata: Metadata = {
  ...generatePageMetadata({
    description:
      "Requests, roadmap, changelog, surveys and status for your workspace.",
    keywords: ["dashboard", "feedback management", "product management"],
    noIndex: true,
    path: "/dashboard",
    title: "Dashboard",
  }),
  // Only the browser knows who is here, so the frame names every page.
  title: null,
};

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <DashboardLayoutClient>{children}</DashboardLayoutClient>;
}
