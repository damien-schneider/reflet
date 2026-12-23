import type { ComponentProps, ReactNode } from "react";
import { useEffect, useState } from "react";
import { useFloatingPosition } from "../../../feedback/ui/floating/position/use-floating-position";
import { CloseIcon } from "../../../feedback/ui/icons";
import { listenToKeydown } from "../../../feedback/ui/widget-events";
import type { SheetNavigationState } from "./sheet-navigation";
import { SheetNavigation } from "./sheet-navigation";
import { useFocusOnNavigation, useSheetFocus } from "./use-sheet-focus";
import { useSheetSize } from "./use-sheet-size";

const FULL_HEIGHT = "calc(100dvh - 24px)";
const SHEET_POSITION_KEY = "reflet-devtools-sheet-position";

export function DevtoolsSheet({
  children,
  footer,
  label = "Reflet devtools",
  navigation,
  onClose,
  side,
}: {
  children: ReactNode;
  footer?: ReactNode;
  label?: string;
  navigation: SheetNavigationState;
  onClose: () => void;
  side: "left" | "right";
}) {
  const { handleProps, size } = useSheetSize(side);
  const floating = useFloatingPosition<HTMLElement>(`top-${side}`, false, {
    anchorSelector: ".dt-sheet",
    persistKey: SHEET_POSITION_KEY,
  });
  const isMoved = floating.position !== null;
  const { rootRef } = floating;
  const [hasEntered, setHasEntered] = useState(false);
  useSheetFocus(rootRef);
  useFocusOnNavigation(rootRef, navigation.place?.id ?? null);

  useEffect(
    () =>
      listenToKeydown(rootRef.current, (event) => {
        if (event.key === "Escape" && !event.isComposing) {
          onClose();
        }
      }),
    [onClose, rootRef]
  );

  return (
    <aside
      aria-label={label}
      className="dt-sheet raised"
      data-entered={hasEntered}
      data-moved={isMoved}
      data-side={side}
      onAnimationEnd={(event) => {
        if (event.target === event.currentTarget) {
          setHasEntered(true);
        }
      }}
      ref={rootRef}
      style={{
        height: size.height ?? (isMoved ? FULL_HEIGHT : undefined),
        width: size.width,
      }}
    >
      <style>{floating.styles}</style>
      <ResizeHandles handleProps={handleProps} />
      <SheetHead
        label={label}
        moveHandle={{
          ...floating.handleProps,
          onDoubleClick: floating.resetPosition,
        }}
        navigation={navigation}
        onClose={onClose}
      />
      <SheetBody navigation={navigation}>{children}</SheetBody>
      {footer}
    </aside>
  );
}

function ResizeHandles({
  handleProps,
}: {
  handleProps: ReturnType<typeof useSheetSize>["handleProps"];
}) {
  return (
    <>
      <button
        aria-label="Resize panel width (double-click to reset)"
        className="dt-resize"
        data-axis="width"
        type="button"
        {...handleProps("width")}
      />
      <button
        aria-label="Resize panel height (double-click for full height)"
        className="dt-resize"
        data-axis="height"
        type="button"
        {...handleProps("height")}
      />
      <button
        aria-label="Resize panel (double-click to reset)"
        className="dt-resize"
        data-axis="both"
        type="button"
        {...handleProps("both")}
      />
    </>
  );
}

function SheetHead({
  label,
  moveHandle,
  navigation,
  onClose,
}: {
  label: string;
  moveHandle: ComponentProps<"button">;
  navigation: SheetNavigationState;
  onClose: () => void;
}) {
  return (
    <div className="dt-sheet-head">
      <button
        aria-label="Move panel (double-click to dock it back)"
        className="dt-sheet-drag"
        title="Drag to move · double-click to dock"
        type="button"
        {...moveHandle}
      />
      <SheetNavigation {...navigation} />
      <button
        aria-label={`Close ${label} panel`}
        className="icon-btn dt-sheet-close"
        onClick={onClose}
        title="Close"
        type="button"
      >
        <CloseIcon />
      </button>
    </div>
  );
}

/** Remounts when the view changes, so each view starts scrolled to its top. */
function SheetBody({
  children,
  navigation,
}: {
  children: ReactNode;
  navigation: SheetNavigationState;
}) {
  const { place, tab, tabs } = navigation;
  return (
    <div
      className="dt-sheet-body"
      key={`${tab}:${place === null ? "root" : "nested"}`}
      role={place === null && tabs.length > 1 ? "tabpanel" : undefined}
      tabIndex={place === null ? undefined : -1}
    >
      {children}
    </div>
  );
}
