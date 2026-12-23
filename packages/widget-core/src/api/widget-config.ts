import type { ApiRequest } from "./client";
import {
  ApiError,
  FORBIDDEN,
  hasStrings,
  isRecord,
  UNAUTHORIZED,
} from "./client";
import type { Workspace } from "./workspace";

/** What the team chose under Settings, Widgets. */
export interface WidgetSettings {
  allowScreenshots: boolean;
  enabled: boolean;
  /** Null means the widget's own word. */
  label: string | null;
  launcher: "hidden" | "icon" | "icon_text" | "text";
  position: "bottom-left" | "bottom-right";
  showReleaseNotes: boolean;
  showRoadmap: boolean;
  whoCanPost: "everyone" | "signed";
}

export interface WidgetConfig {
  hideBranding: boolean;
  isPublic: boolean;
  /** The team reads every idea before it goes public. */
  needsApproval: boolean;
  primaryColor: string | null;
  widget: WidgetSettings;
  /** Null when the workspace is private. */
  workspace: Workspace | null;
}

export const DEFAULT_WIDGET_SETTINGS: WidgetSettings = {
  allowScreenshots: true,
  enabled: true,
  label: null,
  launcher: "icon_text",
  position: "bottom-right",
  showReleaseNotes: true,
  showRoadmap: true,
  whoCanPost: "everyone",
};

/** The badge shows when we don't know: hiding it is what the workspace pays for. */
export const DEFAULT_WIDGET_CONFIG: WidgetConfig = {
  hideBranding: false,
  isPublic: true,
  needsApproval: false,
  primaryColor: null,
  widget: DEFAULT_WIDGET_SETTINGS,
  workspace: null,
};

const oneOf = <T extends string>(
  value: unknown,
  allowed: readonly T[],
  fallback: T
): T => allowed.find((option) => option === value) ?? fallback;

const flag = (value: unknown, fallback: boolean): boolean =>
  typeof value === "boolean" ? value : fallback;

const text = (value: unknown): string | null =>
  typeof value === "string" && value.trim() ? value : null;

const isWorkspace = (data: unknown): data is Workspace =>
  hasStrings(data, ["name", "slug"]);

const parseSettings = (data: unknown): WidgetSettings => {
  const found = isRecord(data) ? data : {};
  const defaults = DEFAULT_WIDGET_SETTINGS;
  return {
    allowScreenshots: flag(found.allowScreenshots, defaults.allowScreenshots),
    enabled: flag(found.enabled, defaults.enabled),
    label: text(found.label),
    launcher: oneOf(
      found.launcher,
      ["icon_text", "icon", "text", "hidden"],
      defaults.launcher
    ),
    position: oneOf(
      found.position,
      ["bottom-right", "bottom-left"],
      defaults.position
    ),
    showReleaseNotes: flag(found.showReleaseNotes, defaults.showReleaseNotes),
    showRoadmap: flag(found.showRoadmap, defaults.showRoadmap),
    whoCanPost: oneOf(
      found.whoCanPost,
      ["everyone", "signed"],
      defaults.whoCanPost
    ),
  };
};

/**
 * Reads an answer of an older or a newer backend: a field we don't understand
 * keeps its default, so a widget on somebody's site never breaks over one.
 */
export const parseWidgetConfig = (data: unknown): WidgetConfig => {
  const found = isRecord(data) ? data : {};
  return {
    hideBranding: flag(found.hideBranding, DEFAULT_WIDGET_CONFIG.hideBranding),
    isPublic: flag(found.isPublic, DEFAULT_WIDGET_CONFIG.isPublic),
    needsApproval: flag(
      found.needsApproval,
      DEFAULT_WIDGET_CONFIG.needsApproval
    ),
    primaryColor: text(found.primaryColor),
    widget: parseSettings(found.widget),
    workspace: isWorkspace(found.workspace) ? found.workspace : null,
  };
};

export type ConfigAnswer =
  /** Reflet refused the key, or this site. Nobody but the developer can fix it. */
  | { reason: string; status: "refused" }
  | { config: WidgetConfig; status: "ready" }
  /** Offline, blocked or down: the widget starts with its defaults. */
  | { config: WidgetConfig; status: "unreachable" };

const isRefusal = (error: unknown): error is ApiError =>
  error instanceof ApiError &&
  (error.status === UNAUTHORIZED || error.status === FORBIDDEN);

/**
 * Asked once, when the widget mounts. It is also what turns the Install page to
 * "Connected".
 */
export const loadWidgetConfig = async (
  request: ApiRequest,
  sdkVersion?: string
): Promise<ConfigAnswer> => {
  const query = sdkVersion
    ? `?sdkVersion=${encodeURIComponent(sdkVersion)}`
    : "";
  try {
    const data = await request(`/api/v1/widget/config${query}`);
    return { config: parseWidgetConfig(data), status: "ready" };
  } catch (error) {
    return isRefusal(error)
      ? { reason: error.message, status: "refused" }
      : { config: DEFAULT_WIDGET_CONFIG, status: "unreachable" };
  }
};
