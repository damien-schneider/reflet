import type { WidgetValues } from "@/features/widget-settings/lib/widget-values";

export const POSITIONS = [
  { label: "Bottom right", value: "bottom-right" },
  { label: "Bottom left", value: "bottom-left" },
] as const;

export interface WidgetFieldsProps {
  isReadOnly: boolean;
  onEdit: (edits: Partial<WidgetValues>) => void;
  values: WidgetValues;
}
