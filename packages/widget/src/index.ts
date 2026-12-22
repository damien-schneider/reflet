import { RefletWidget } from "./widget";

declare global {
  interface Window {
    __refletWidgetInstance?: RefletWidget;
    RefletWidget?: typeof RefletWidget;
  }
}

const loaderScript = document.currentScript;

function initWidget(): void {
  if (!(loaderScript instanceof HTMLScriptElement)) {
    return;
  }

  const widgetId = loaderScript.getAttribute("data-widget-id");
  if (!widgetId) {
    console.error(
      "[Reflet] The chat needs a data-widget-id on its script tag."
    );
    return;
  }

  const { theme } = loaderScript.dataset;
  const widget = new RefletWidget(widgetId, {
    theme: theme === "light" || theme === "dark" ? theme : "auto",
  });
  window.__refletWidgetInstance = widget;
  widget.init();
}

window.RefletWidget = RefletWidget;

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initWidget);
} else {
  initWidget();
}
