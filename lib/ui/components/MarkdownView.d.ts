import { type ReactNode } from "react";
import { type SlotProps } from "../theme/slots.js";
import { type MarkdownConfig } from "./markdownConfig.js";
import { type MarkdownTableCell } from "./markdownTable.js";
/** `onLinkPress`, `links` and `prepare` win over the ones on `UIProvider`. */
export type MarkdownViewProps = SlotProps<"MarkdownView"> & MarkdownConfig & {
    /** The Markdown. Nothing shows while it is empty. */
    value: string | null | undefined;
    /**
     * Lets people select the words. On by default. Code can always be selected, and
     * links still open on a press.
     */
    selectable?: boolean;
    /**
     * Draws a table cell your own way, such as a status as a `Badge`. Return undefined
     * for the usual text. Its column gets room for the cell's words on one line, with a
     * badge around them.
     */
    renderTableCell?: (cell: MarkdownTableCell) => ReactNode;
    testID?: string;
};
/** Shows Markdown as text and views. It never runs or draws HTML. */
export declare const MarkdownView: ({ value, onLinkPress: ownLinkPress, links: ownLinks, prepare: ownPrepare, selectable, renderTableCell, testID, styles: slotStyles, style, }: MarkdownViewProps) => import("react").JSX.Element | null;
