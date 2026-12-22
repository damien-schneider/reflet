export const PREVIEW_PARAM = "preview";

export const PREVIEW_VIEWS = [
  { label: "Page", value: "page" },
  { label: "Subscriber email", value: "email" },
  { label: "Email to who asked", value: "asked" },
] as const;

export type PreviewView = (typeof PREVIEW_VIEWS)[number]["value"];

/** Which preview an address asks for. Null while writing. */
export const previewFrom = (params: URLSearchParams): PreviewView | null => {
  const value = params.get(PREVIEW_PARAM);
  return PREVIEW_VIEWS.find((view) => view.value === value)?.value ?? null;
};

/** Changes the address without leaving the page or losing what is typed. */
export function showPreview(view: PreviewView | null) {
  const url = new URL(window.location.href);
  if (view) {
    url.searchParams.set(PREVIEW_PARAM, view);
  } else {
    url.searchParams.delete(PREVIEW_PARAM);
  }
  window.history.replaceState(null, "", url);
}
