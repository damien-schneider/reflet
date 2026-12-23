import { Fragment } from "react";
import type { FormDialogProps } from "@/components/ui/form/form-dialog";
import { FormDialog } from "@/components/ui/form/form-dialog";
import type { OpenRecord } from "@/hooks/use-open-record";

interface RecordDialogProps<Item extends { _id: string }>
  extends Omit<
    FormDialogProps,
    "children" | "onOpenChange" | "open" | "title"
  > {
  /** The form over the record. */
  children: (record: Item) => React.ReactNode;
  opened: OpenRecord<Item>;
  title: (record: Item) => string;
}

/** Where a record of a list is changed. It stays when its row is gone. */
export function RecordDialog<Item extends { _id: string }>({
  children,
  opened: { isOpen, onOpenChange, record },
  title,
  ...rest
}: RecordDialogProps<Item>) {
  return (
    <FormDialog
      {...rest}
      onOpenChange={onOpenChange}
      open={isOpen}
      title={record ? title(record) : ""}
    >
      {record ? <Fragment key={record._id}>{children(record)}</Fragment> : null}
    </FormDialog>
  );
}
