import Image from "next/image";

/** Google asks for its own colors on a sign-in button, so this one is a file. */
export function GoogleMark() {
  return (
    <Image
      alt=""
      className="size-4 shrink-0"
      height={16}
      src="/logos/google.svg"
      unoptimized
      width={16}
    />
  );
}
