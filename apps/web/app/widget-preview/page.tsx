import type { Metadata } from "next";
import { WidgetPreviewFrame } from "@/features/widget-settings/preview/widget-preview-frame";

export const metadata: Metadata = {
  robots: { follow: false, index: false },
  title: "Widget preview",
};

export default function WidgetPreviewPage() {
  return <WidgetPreviewFrame />;
}
