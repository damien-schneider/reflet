import { cn } from "@ctrl-ui/react/lib/cn";
import { SidebarMenuButton, SidebarMenuItem } from "@ctrl-ui/react/ui/sidebar";
import { useId } from "react";
import { ProductIcon } from "@/components/brand/product-icon";
import type { ProductIconName } from "@/components/brand/product-icon-shapes";
import { GoKeyMark } from "@/features/dashboard/components/rail/tile/go-key-mark";
import { RailTip } from "@/features/dashboard/components/rail/tile/rail-tip";
import { SignalMark } from "@/features/dashboard/components/signal/signal-mark";
import type { SignalTone } from "@/features/dashboard/lib/navigation/waiting";

interface RailTileProps
  extends Omit<
    React.ComponentProps<typeof SidebarMenuButton>,
    "children" | "size" | "tooltip"
  > {
  /** What waits, for the tip and for a screen reader. */
  detail?: string;
  /** While G is held in mind: the letter that opens this section. */
  goKey?: string;
  /** One of the product's icons, or a drawing of its own at 20px. */
  icon: ProductIconName | React.ReactElement;
  /** Shown in the tip, e.g. "G I". */
  keys?: string;
  label: string;
  tone?: SignalTone;
}

/** A 36px tile of the rail. Its name is the label, alone and exact. */
export function RailTile({
  className,
  detail,
  goKey,
  icon,
  isActive,
  keys,
  label,
  tone,
  ...props
}: RailTileProps) {
  const detailId = useId();

  return (
    <SidebarMenuItem>
      <SidebarMenuButton
        {...props}
        aria-describedby={detail ? detailId : undefined}
        className={cn(
          "size-9 justify-center overflow-visible pointer-coarse:size-11",
          "[--cui-sidebar-menu-button-padding-block:0px] [--cui-sidebar-menu-button-padding-inline:0px]",
          className
        )}
        isActive={isActive}
        tooltip={<RailTip detail={detail} keys={keys} label={label} />}
      >
        <SignalMark tone={tone}>
          {typeof icon === "string" ? (
            <ProductIcon active={isActive} name={icon} />
          ) : (
            icon
          )}
        </SignalMark>
        <span className="sr-only">{label}</span>
        {goKey ? <GoKeyMark>{goKey}</GoKeyMark> : null}
      </SidebarMenuButton>
      {detail ? (
        <span hidden id={detailId}>
          {detail}
        </span>
      ) : null}
    </SidebarMenuItem>
  );
}
