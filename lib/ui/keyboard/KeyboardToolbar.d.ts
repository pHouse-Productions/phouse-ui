import { type SlotProps } from "../theme/slots.js";
export type KeyboardToolbarProps = SlotProps<"KeyboardToolbar"> & {
    /** Set the same value as `inputAccessoryViewID` on each field it serves. */
    id: string;
    /** Moves to the field above. Leave out both moves for a lone field. */
    onPrevious?: () => void;
    onNext?: () => void;
    canGoPrevious?: boolean;
    canGoNext?: boolean;
    /** Runs instead of closing the keyboard. */
    onDone?: () => void;
    doneLabel?: string;
};
/**
 * A bar on top of the iOS keyboard. Number pads have no return key and a
 * `TextArea` uses it for new lines, so this is their way out. Draws nothing on
 * Android and the web, where the system already offers one.
 */
export declare const KeyboardToolbar: (props: KeyboardToolbarProps) => import("react").JSX.Element | null;
/** The bar itself, apart from its iOS host so tests can reach it. */
export declare const KeyboardToolbarBar: ({ onPrevious, onNext, canGoPrevious, canGoNext, onDone, doneLabel, styles: slotStyles, style, }: KeyboardToolbarProps) => import("react").JSX.Element;
