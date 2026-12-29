import { type SlotProps } from "../theme/slots.js";
export type MarkdownViewProps = SlotProps<"MarkdownView"> & {
    /** The Markdown. Nothing shows while it is empty. */
    value: string | null | undefined;
    /**
     * Opens a link your own way, such as inside the app. Without it, a browser opens a
     * new tab and a phone asks the system. Only `http:`, `https:` and `mailto:` addresses
     * become links.
     */
    onLinkPress?: (href: string) => void;
    testID?: string;
};
/** Shows Markdown as text and views. It never runs or draws HTML. */
export declare const MarkdownView: ({ value, onLinkPress, testID, styles: slotStyles, style, }: MarkdownViewProps) => import("react").JSX.Element | null;
