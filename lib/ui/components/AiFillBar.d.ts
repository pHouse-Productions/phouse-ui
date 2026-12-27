import type { AiFormFill } from "../hooks/useAiFormFill.js";
import { type SlotProps } from "../theme/slots.js";
import type { AiAttachment } from "./aiFillModel.js";
/** What the bar needs, whatever field names the form has. */
type FillState = Pick<AiFormFill, "prompt" | "setPrompt" | "attachments" | "addAttachment" | "removeAttachment" | "canFill" | "isFilling" | "error" | "foundNothing" | "fill" | "retry" | "pendingCount" | "acceptAll" | "discardAll">;
export type AiFillBarOptions = {
    label?: string;
    placeholder?: string;
    /** Buttons that put example text in the box. */
    samples?: readonly {
        label: string;
        prompt: string;
        attachments?: readonly AiAttachment[];
    }[];
    /** Opens your file picker. Resolve to null when someone cancels. */
    onPickAttachment?: () => Promise<AiAttachment | null>;
    /** Stops new requests, for example while the form saves. */
    disabled?: boolean;
};
export type AiFillBarProps = SlotProps<"AiFillBar"> & AiFillBarOptions & {
    /** State from `useAiFormFill`. */
    fill: FillState;
};
/** Turns pasted text into suggested field values. */
export declare const AiFillBar: ({ fill, label, placeholder, samples, onPickAttachment, disabled, styles: slotStyles, style, }: AiFillBarProps) => import("react").JSX.Element;
export {};
