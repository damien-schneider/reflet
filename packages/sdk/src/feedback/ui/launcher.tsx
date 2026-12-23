import type { ReactNode, Ref } from "react";
import { LightbulbIcon } from "./icons";

const ICON_AND_TEXT = "icon_text";

/** The button that waits on the page. An icon alone still has its word, as its name and its tooltip. */
export function Launcher({
  buttonRef,
  label,
  onClick,
  shape,
}: {
  buttonRef?: Ref<HTMLButtonElement>;
  label: string;
  onClick: () => void;
  shape: "icon" | "icon_text" | "text";
}) {
  const isIconOnly = shape === "icon";
  const parts: ReactNode[] = [
    (isIconOnly || shape === ICON_AND_TEXT) && <LightbulbIcon key="icon" />,
    !isIconOnly && <span key="label">{label}</span>,
  ];
  return (
    <button
      aria-expanded={false}
      aria-label={isIconOnly ? label : undefined}
      className="launcher"
      data-shape={shape}
      onClick={onClick}
      ref={buttonRef}
      title={isIconOnly ? label : undefined}
      type="button"
    >
      {parts}
    </button>
  );
}
