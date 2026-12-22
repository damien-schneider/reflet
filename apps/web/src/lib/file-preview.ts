export interface FilePreview {
  /** Once the file is gone from the page. */
  free: () => void;
  url: string;
}

/** Shows a file before it is uploaded. */
export const previewFile = (file: File): FilePreview => {
  const url = URL.createObjectURL(file);
  return { free: () => URL.revokeObjectURL(url), url };
};
