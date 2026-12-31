import { type SlotProps } from "../theme/slots.js";
import { type MarkdownConfig } from "./markdownConfig.js";
/** `onLinkPress` and `prepare` win over the ones on `UIProvider`. */
export type MarkdownViewProps = SlotProps<"MarkdownView"> & MarkdownConfig & {
    /** The Markdown. Nothing shows while it is empty. */
    value: string | null | undefined;
    testID?: string;
};
/** Shows Markdown as text and views. It never runs or draws HTML. */
export declare const MarkdownView: ({ value, onLinkPress: ownLinkPress, prepare: ownPrepare, testID, styles: slotStyles, style, }: MarkdownViewProps) => import("react").JSX.Element | null;
