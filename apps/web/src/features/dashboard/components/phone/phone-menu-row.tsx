import {
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@ctrl-ui/react/ui/sidebar";
import { Text } from "@ctrl-ui/react/ui/typography";
import Link from "next/link";

interface PhoneMenuRowProps {
  /** At the end of the row: what waits there. */
  children?: React.ReactNode;
  href: string;
  icon: React.ReactNode;
  isActive: boolean;
  label: string;
}

/** A place in the sheet. Going there puts the sheet away. */
export function PhoneMenuRow({
  children,
  href,
  icon,
  isActive,
  label,
}: PhoneMenuRowProps) {
  const { setOpenMobile } = useSidebar();
  return (
    <SidebarMenuItem>
      <SidebarMenuButton
        className="h-11 gap-3"
        isActive={isActive}
        render={<Link href={href} onNavigate={() => setOpenMobile(false)} />}
      >
        {icon}
        <span className="flex-1">{label}</span>
        {children ? (
          <Text
            as="span"
            className="flex min-w-0 items-center gap-1.5"
            size="label"
            tone="muted"
          >
            {children}
          </Text>
        ) : null}
      </SidebarMenuButton>
    </SidebarMenuItem>
  );
}
