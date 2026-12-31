import {
  toPlainText,
  type MarkdownAlign,
  type MarkdownInline,
  type MarkdownTable,
} from "./markdownModel";

/** One cell under the header, as `renderTableCell` gets it. */
export type MarkdownTableCell = {
  /** Its words, without marks. */
  text: string;
  /** Counts from 0, without the header. */
  row: number;
  column: number;
  /** The words at the top of its column. */
  header: string;
  align: MarkdownAlign;
};

/** How wide a piece of text gets, as far as its style tells. */
export type TextMetrics = {
  fontSize: number;
  letterSpacing?: number;
  isMono?: boolean;
  isBold?: boolean;
  isUppercase?: boolean;
};

const symbol = "[$€£¥₹]";
const currency = "(?:USD|CAD|EUR|GBP|AUD)";
/** 1234.5, 1,234.50, 1,00,000 as in India, 1.234,50, 12,50 and .5 */
const amount =
  "(?:\\d+(?:\\.\\d+)?|\\d{1,3}(?:,\\d{3})+(?:\\.\\d+)?|\\d{1,2}(?:,\\d{2})+,\\d{3}(?:\\.\\d+)?|\\d{1,3}(?:\\.\\d{3})+(?:,\\d+)?|\\d+,\\d{2}|\\.\\d+)";
const sign = "[-−+]?";
/** The money sign stands before the amount or after it, and never on both sides. */
const figures = [
  `${sign}\\s?(?:(?:${currency}\\s?|[a-z]{1,2})?${symbol}|${currency})\\s?${sign}${amount}\\s?[kmb]?(?:\\s?${currency})?`,
  `${sign}\\s?${amount}\\s?(?:%|[kmb]?\\s?(?:${symbol}|${currency})|[kmbx]|h|hrs?|hours?|d|days?)?`,
].map((pattern) => new RegExp(`^${pattern}$`, "i"));
const signs = /[-−+]/g;

/** Whether text is one amount. Brackets around it make it negative, so no sign fits in. */
const isFigure = (text: string): boolean => {
  const inner = /^\(\s?(.*?)\s?\)$/.exec(text)?.[1];
  const signCount = text.match(signs)?.length ?? 0;
  return (
    signCount <= (inner === undefined ? 1 : 0) &&
    figures.some((pattern) => pattern.test(inner ?? text))
  );
};
const blank = /^(?:[-–—]|n\/a)?$/i;

/**
 * Which columns hold only figures, such as money, percentages, hours or counts. Empty
 * cells and dashes do not count, and a column with nothing else is not one.
 */
export const getNumericColumns = ({
  header,
  rows,
}: Pick<MarkdownTable, "header" | "rows">): boolean[] =>
  header.map((_, column) => {
    const texts = rows
      .map((row) => toPlainText(row[column] ?? []).trim())
      .filter((text) => !blank.test(text));
    return texts.length > 0 && texts.every((text) => isFigure(text));
  });

/**
 * Widths of characters as parts of the font size, on the wide side of common fonts, so
 * that a figure never breaks. Digits all have the same width.
 */
const glyphs: readonly (readonly [RegExp, number])[] = [
  [/[\d$]/, 0.65],
  [/[ .,:;'!|ijlI]/, 0.27],
  [/[frt()[\]]/, 0.375],
  [/[mMW@%]/, 0.97],
  [/[A-Zw&]/, 0.74],
  // Chinese, Japanese and Korean, and emoji.
  [/[\u2e80-\uffff]/, 1],
];
const usualGlyph = 0.59;
const monoGlyph = 0.61;
/** Bold letters are wider. The figures above have room for bold already. */
const boldLetter = 1.08;
const isLetter = (char: string) => char.toLowerCase() !== char.toUpperCase();

const measureText = (
  text: string,
  { fontSize, letterSpacing = 0, isMono, isBold, isUppercase }: TextMetrics,
): number =>
  [...(isUppercase ? text.toUpperCase() : text)].reduce((width, char) => {
    const glyph = glyphs.find(([pattern]) => pattern.test(char))?.[1];
    const part = isMono && glyph !== 1 ? monoGlyph : (glyph ?? usualGlyph);
    const weight = isBold && !isMono && isLetter(char) ? boldLetter : 1;
    return width + part * weight * fontSize + letterSpacing;
  }, 0);

const hasMark = (
  nodes: readonly MarkdownInline[],
  type: MarkdownInline["type"],
): boolean =>
  nodes.some(
    (node) =>
      node.type === type ||
      ("children" in node && hasMark(node.children, type)),
  );

const minColumn = 44;
/** Longer words break, at the usual size of 12. Figures do not. */
const maxWord = 100;
const maxColumn = 280;
/** Padding, a dot and an edge around a status in a cell of your own. */
const ownCellChrome = 36;

export type MarkdownTableLayout = {
  /** `min` shows the longest word. `natural` needs no second line. */
  columns: { min: number; natural: number }[];
  /** The table wraps down to this width, and scrolls sideways in anything narrower. */
  minWidth: number;
};

/**
 * How narrow and how wide each column wants to be. Columns wrap between words first, and
 * the table only scrolls when its longest words do not fit side by side.
 */
export const getMarkdownTableLayout = ({
  table: { header, rows },
  numeric,
  isOwnCell = () => false,
  headerText,
  cellText,
  numberText = cellText,
  cellPadding,
  frame,
}: {
  table: Pick<MarkdownTable, "header" | "rows">;
  numeric: readonly boolean[];
  /** Whether the app draws this cell. It then never wraps. */
  isOwnCell?: (row: number, column: number) => boolean;
  headerText: TextMetrics;
  cellText: TextMetrics;
  /** For columns of figures, which can have a font of their own. */
  numberText?: TextMetrics;
  /** Left and right together. */
  cellPadding: number;
  /** The left and right edge of the table together. */
  frame: number;
}): MarkdownTableLayout => {
  const columns = header.map((title, column) => {
    let word = 0;
    let line = 0;
    const add = (
      nodes: readonly MarkdownInline[],
      base: TextMetrics,
      kind: "words" | "figure" | "own",
    ) => {
      const isCode = hasMark(nodes, "code");
      const metrics = {
        ...base,
        isMono: isCode || base.isMono,
        isBold: base.isBold || hasMark(nodes, "strong"),
      };
      // Inline code has a little padding of its own.
      const extra = kind === "own" ? ownCellChrome : isCode ? 8 : 0;
      const measure = (text: string) => measureText(text, metrics) + extra;
      const text = toPlainText(nodes);
      const cap =
        kind === "words" ? (maxWord * metrics.fontSize) / 12 : maxColumn;
      const words = kind === "own" ? [text] : text.split(/\s+/);
      for (const part of words)
        word = Math.max(word, Math.min(cap, measure(part)));
      for (const part of text.split("\n")) line = Math.max(line, measure(part));
    };
    add(title, headerText, "words");
    const isNumeric = numeric[column] === true;
    rows.forEach((row, index) => {
      if (isOwnCell(index, column)) add(row[column] ?? [], cellText, "own");
      else if (isNumeric) add(row[column] ?? [], numberText, "figure");
      else add(row[column] ?? [], cellText, "words");
    });
    const min = Math.max(minColumn, Math.ceil(word) + cellPadding);
    const natural = Math.min(maxColumn, Math.ceil(line) + cellPadding);
    return { min, natural: Math.max(min, natural) };
  });
  return {
    columns,
    minWidth: columns.reduce((sum, { min }) => sum + min, frame),
  };
};
