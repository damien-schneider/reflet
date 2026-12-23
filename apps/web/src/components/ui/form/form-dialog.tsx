import {
  ResponsiveDialog,
  ResponsiveDialogContent,
  ResponsiveDialogDescription,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
} from "@ctrl-ui/react/ui/responsive-dialog";
import { useFocusReturn } from "@/hooks/use-focus-return";

/** Room to write in. The width of Control UI is enough for short fields. */
const WIDE_CLASS = "[--cui-popup-dialog-max-inline-size:38rem]";

export interface FormDialogProps {
  /** A DialogForm, or what stands in for one. */
  children: React.ReactNode;
  description?: React.ReactNode;
  /** For sentences and lists. A name and a choice need no more than usual. */
  isWide?: boolean;
  onOpenChange: (isOpen: boolean) => void;
  open: boolean;
  title: string;
}

/** Where something is made or changed: two widths, and a sheet on phones. */
export function FormDialog({
  children,
  description,
  isWide = false,
  onOpenChange,
  open,
  title,
}: FormDialogProps) {
  useFocusReturn(open);
  return (
    <ResponsiveDialog onOpenChange={onOpenChange} open={open}>
      <ResponsiveDialogContent
        dialogClassName={isWide ? WIDE_CLASS : undefined}
      >
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>{title}</ResponsiveDialogTitle>
          {description ? (
            <ResponsiveDialogDescription>
              {description}
            </ResponsiveDialogDescription>
          ) : null}
        </ResponsiveDialogHeader>
        {children}
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  );
}
