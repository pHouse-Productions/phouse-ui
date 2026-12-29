import { type SlotProps } from "../theme/slots.js";
import { type Command } from "./commandModel.js";
export type CommandPaletteProps = SlotProps<"CommandPalette"> & {
    visible: boolean;
    onClose: () => void;
    commands: readonly Command[];
    title?: string;
    searchPlaceholder?: string;
    /** Shown while there are no commands at all. */
    emptyText?: string;
};
/** Finds and runs a command, with the arrow keys and Enter or with a tap. */
export declare const CommandPalette: ({ visible, onClose, commands, title, searchPlaceholder, emptyText, styles: slotStyles, style, }: CommandPaletteProps) => import("react").JSX.Element;
