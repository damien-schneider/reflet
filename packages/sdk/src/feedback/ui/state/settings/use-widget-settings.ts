import type { WidgetConfig } from "@reflet/widget-core/api/widget-config";
import { DEFAULT_WIDGET_CONFIG } from "@reflet/widget-core/api/widget-config";
import { useEffect, useState } from "react";
import { resolveApiUrl } from "../../../../client";
import type { RefletFeedbackProps } from "../../../types";
import { DEFAULT_WIDGET_LABELS } from "../../../types";
import { loadSettings } from "./load-settings";

/** After this long the launcher shows with its defaults: a slow answer must not hide it. */
const SETTLING_TIMEOUT = 3000;

type Status = "ready" | "refused" | "settling";

function useRemoteConfig(publicKey: string | null, baseUrl: string) {
  const [config, setConfig] = useState<WidgetConfig>(DEFAULT_WIDGET_CONFIG);
  const [status, setStatus] = useState<Status>(
    publicKey ? "settling" : "ready"
  );

  useEffect(() => {
    if (!publicKey) {
      setStatus("ready");
      return;
    }
    let isCurrent = true;
    const settle = setTimeout(() => setStatus("ready"), SETTLING_TIMEOUT);
    loadSettings(baseUrl, publicKey).then((answer) => {
      if (!isCurrent) {
        return;
      }
      clearTimeout(settle);
      if (answer.status === "refused") {
        console.error(`[Reflet] The feedback widget is off: ${answer.reason}`);
        setStatus("refused");
        return;
      }
      setConfig(answer.config);
      setStatus("ready");
    });
    return () => {
      isCurrent = false;
      clearTimeout(settle);
    };
  }, [baseUrl, publicKey]);

  return { config, status };
}

/**
 * What the team chose under Settings, Widgets, read once when the widget
 * mounts. A prop always wins: the developer wrote it for this one place.
 */
export function useWidgetSettings(
  props: RefletFeedbackProps,
  access: {
    baseUrl: string | undefined;
    publicKey: string | null;
    userToken: string | undefined;
  }
) {
  const { config, status } = useRemoteConfig(
    access.publicKey,
    resolveApiUrl(access.baseUrl)
  );
  const { hideBranding, workspace, widget } = config;
  return {
    allowScreenshots: widget.allowScreenshots,
    hideBranding,
    isEnabled:
      props.enabled !== false && widget.enabled && status !== "refused",
    /** The launcher waits for its place and its word, so it never jumps. */
    isSettling: status === "settling",
    labels: {
      ...DEFAULT_WIDGET_LABELS,
      ...(widget.label ? { trigger: widget.label } : {}),
      ...props.labels,
    },
    launcher: widget.launcher,
    needsSignIn: widget.whoCanPost === "signed" && !access.userToken,
    position: props.position ?? widget.position,
    primaryColor: props.primaryColor ?? config.primaryColor ?? undefined,
    workspace,
  };
}

export type WidgetSettings = ReturnType<typeof useWidgetSettings>;
