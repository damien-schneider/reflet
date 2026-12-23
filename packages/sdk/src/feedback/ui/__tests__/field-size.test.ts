import { FIELDS_CSS } from "@reflet/widget-core/theme/base-css";
import { expect, it } from "vitest";
import { DIALOG_CSS } from "../../../react-feedback-styles";
import { WIDGET_STYLES } from "../styles";

// The shared rule wins over every size in these styles, so iOS never zooms.
it.each([
  ["the widget and the devtools", WIDGET_STYLES],
  ["the dialog", DIALOG_CSS],
])("%s takes the touch size of the shared fields", (_name, css) => {
  expect(css).toContain(FIELDS_CSS);
  expect(css).not.toMatch(/\.field[^{}]*\{[^}]*font-size:[^;}]*!important/);
});
