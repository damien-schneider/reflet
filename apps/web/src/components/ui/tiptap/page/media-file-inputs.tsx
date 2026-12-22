import { Input } from "@ctrl-ui/react/ui/input";

interface MediaFileInputsProps {
  imageInputRef: React.RefObject<HTMLInputElement | null>;
  onImageChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
  onVideoChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
  videoInputRef: React.RefObject<HTMLInputElement | null>;
}

/** The file pickers behind the image and the video commands. */
export function MediaFileInputs({
  imageInputRef,
  videoInputRef,
  onImageChange,
  onVideoChange,
}: MediaFileInputsProps) {
  return (
    <>
      <Input
        accept="image/*"
        aria-label="Upload an image"
        className="hidden"
        onChange={onImageChange}
        ref={imageInputRef}
        type="file"
      />
      <Input
        accept="video/*"
        aria-label="Upload a video"
        className="hidden"
        onChange={onVideoChange}
        ref={videoInputRef}
        type="file"
      />
    </>
  );
}
