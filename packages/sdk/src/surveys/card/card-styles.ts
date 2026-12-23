import { SURVEY_CSS } from "@reflet/widget-core/survey/survey-css";
import type { WidgetTheme } from "@reflet/widget-core/theme/theme-css";
import { themeCss } from "@reflet/widget-core/theme/theme-css";

const THEMES: readonly WidgetTheme[] = ["light", "dark", "auto"];

/** The card carries its own colors, so it looks the same in a shadow root and in a page. */
export const SURVEY_CARD_STYLES: string =
  THEMES.map((theme) =>
    themeCss({ selector: `.rf-survey[data-theme="${theme}"]`, theme })
  ).join("") + SURVEY_CSS;
