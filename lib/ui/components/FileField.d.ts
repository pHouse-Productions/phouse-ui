import { type UseFileFieldOptions } from "../hooks/useFileField.js";
import { type SlotProps } from "../theme/slots.js";
export type FileFieldProps<Uploaded, Read> = UseFileFieldOptions<Uploaded, Read> & SlotProps<"FileField"> & {
    label?: string;
    /** What people may add, such as "PDF or photo, up to 10 MB". */
    description?: string;
    /** A validation message, such as "Add the signed quote". */
    error?: string;
    required?: boolean;
    testID?: string;
};
/**
 * Drop files or press to pick them. Each one uploads right away, and gets read by
 * AI when you pass `read`.
 */
export declare const FileField: <Uploaded, Read = never>({ label, description, error, required, testID, styles: slotStyles, style, ...options }: FileFieldProps<Uploaded, Read>) => import("react").JSX.Element;
