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
export type MarkdownAlign = "left" | "center" | "right";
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
    /** Undefined where the author gave a column no colons. */
    align: (MarkdownAlign | undefined)[];
    header: MarkdownInline[][];
    rows: MarkdownInline[][][];
};
export type MarkdownTable = Extract<MarkdownBlock, {
    type: "table";
}>;
/**
 * The address when it is safe to open, or null. Only web pages and email: a
 * `javascript:` or `data:` address could run code in the app.
 */
export declare const getSafeHref: (address: string) => string | null;
/**
 * A path inside the app, such as `/clients/12`, or null. A browser reads `//host` and
 * `/\host` as another website, so slashes may not repeat and backslashes are out.
 */
export declare const getAppPath: (address: string) => string | null;
export declare const parseInline: (text: string, depth?: number, inLink?: boolean, 
/** Leaves out the address of a picture without a label. */
isPlain?: boolean) => MarkdownInline[];
/** Only the words, without any marks. */
export declare const toPlainText: (nodes: readonly MarkdownInline[]) => string;
/**
 * Reads the Markdown people write in comments and descriptions. Any text gives a
 * result: what is not Markdown stays as it was typed. HTML is never run, and line
 * breaks are kept, as in a GitHub comment.
 */
export declare const parseMarkdown: (source: string) => MarkdownBlock[];
/**
 * The words of Markdown without its marks, for exports, subtitles and previews. Links and
 * pictures leave their label, and a picture without one leaves nothing. Numbered lists keep their numbers. A table gives one line
 * per row, with a tab between cells. For a single line, also replace `/\s+/g` with a space.
 */
export declare const markdownToPlainText: (source: string) => string;
