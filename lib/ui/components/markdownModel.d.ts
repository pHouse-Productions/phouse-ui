export type MarkdownInline = {
    type: "text";
    text: string;
} | {
    type: "code";
    text: string;
} | {
    type: "strong" | "emphasis" | "strike";
    children: readonly MarkdownInline[];
} | {
    type: "link";
    href: string;
    children: readonly MarkdownInline[];
};
export type MarkdownItem = {
    /** Null for a plain item, or whether its task is done. */
    checked: boolean | null;
    blocks: readonly MarkdownBlock[];
};
type Align = "left" | "center" | "right";
export type MarkdownBlock = {
    type: "heading";
    level: 1 | 2 | 3 | 4;
    children: MarkdownInline[];
} | {
    type: "paragraph";
    children: MarkdownInline[];
} | {
    type: "code";
    language: string;
    text: string;
} | {
    type: "quote";
    blocks: MarkdownBlock[];
} | {
    type: "list";
    /** The first number, or null for dots. */
    start: number | null;
    items: MarkdownItem[];
} | {
    type: "rule";
} | {
    type: "table";
    align: Align[];
    header: MarkdownInline[][];
    rows: MarkdownInline[][][];
};
/**
 * The address when it is safe to open, or null. Only web pages and email: a
 * `javascript:` or `data:` address could run code in the app.
 */
export declare const getSafeHref: (address: string) => string | null;
export declare const parseInline: (text: string, depth?: number, inLink?: boolean) => MarkdownInline[];
/** Only the words, without any marks. */
export declare const toPlainText: (nodes: readonly MarkdownInline[]) => string;
/**
 * Reads the Markdown people write in comments and descriptions. Any text gives a
 * result: what is not Markdown stays as it was typed. HTML is never run, and line
 * breaks are kept, as in a GitHub comment.
 */
export declare const parseMarkdown: (source: string) => MarkdownBlock[];
export {};
