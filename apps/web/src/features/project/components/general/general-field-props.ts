import type {
  GeneralErrors,
  GeneralValues,
} from "@/features/project/lib/general-values";

/** What every group of General gets: the values, and a way to edit them. */
export interface GeneralFieldProps {
  errors: GeneralErrors;
  /** For a member: the page reads the same, nothing can be changed. */
  isReadOnly: boolean;
  onEdit: (edits: Partial<GeneralValues>) => void;
  values: GeneralValues;
}
