export type MarkdownInline =
  | { type: "text"; text: string }
  | { type: "code"; text: string }
  | {
      type: "strong" | "emphasis" | "strike";
      children: readonly MarkdownInline[];
    }
  | { type: "link"; href: string; children: readonly MarkdownInline[] };

export type MarkdownItem = {
  /** Null for a plain item, or whether its task is done. */
  checked: boolean | null;
  blocks: readonly MarkdownBlock[];
};
export type MarkdownAlign = "left" | "center" | "right";

export type MarkdownBlock =
  | { type: "heading"; level: 1 | 2 | 3 | 4; children: MarkdownInline[] }
  | { type: "paragraph"; children: MarkdownInline[] }
  | { type: "code"; language: string; text: string }
  | { type: "quote"; blocks: MarkdownBlock[] }
  | {
      type: "list";
      /** The first number, or null for dots. */
      start: number | null;
      items: MarkdownItem[];
    }
  | { type: "rule" }
  | {
      type: "table";
      /** Undefined where the author gave a column no colons. */
      align: (MarkdownAlign | undefined)[];
      header: MarkdownInline[][];
      rows: MarkdownInline[][][];
    };

export type MarkdownTable = Extract<MarkdownBlock, { type: "table" }>;

/** Deeper than anyone writes. Below it, marks stay as they were typed. */
const maxDepth = 12;

/**
 * The address when it is safe to open, or null. Only web pages and email: a
 * `javascript:` or `data:` address could run code in the app.
 */
export const getSafeHref = (address: string): string | null => {
  const href = address.trim();
  // Browsers skip control characters, so they could hide another scheme.
  return /^(?:https?:\/\/|mailto:)[^\s\u0000-\u001f\u007f]+$/i.test(href)
    ? href
    : null;
};

/**
 * A path inside the app, such as `/clients/12`, or null. A browser reads `//host` and
 * `/\host` as another website, so slashes may not repeat and backslashes are out.
 */
export const getAppPath = (address: string): string | null => {
  const path = address.trim();
  return /^\/[^\s\\\u0000-\u001f\u007f]*$/.test(path) &&
    !/^[^?#]*\/\//.test(path)
    ? path
    : null;
};

const entities: Readonly<Record<string, string>> = {
  amp: "&",
  apos: "'",
  gt: ">",
  lt: "<",
  nbsp: "\u00a0",
  quot: '"',
};
const decodeEntity = (name: string): string | undefined => {
  if (!name.startsWith("#")) return entities[name.toLowerCase()];
  const code = /^#x/i.test(name)
    ? parseInt(name.slice(2), 16)
    : parseInt(name.slice(1), 10);
  return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : undefined;
};

/** Runs a sticky pattern at one place. */
const matchAt = (pattern: RegExp, text: string, index: number) => {
  pattern.lastIndex = index;
  return pattern.exec(text);
};
const patterns = {
  escape: /\\([!-/:-@[-`{-~\n])/y,
  ticks: /`+/y,
  // An address may hold one level of brackets, as in Wikipedia's.
  target:
    /\(\s{0,9}(?:<([^<>\n]*)>|((?:[^\s()\\]|\\.|\([^\s()]*\))*))(?:\s{1,9}(?:"[^"]*"|'[^']*'))?\s{0,9}\)/y,
  angleLink: /<((?:https?:\/\/|mailto:)[^\s<>]+)>/iy,
  bareLink: /https?:\/\/[^\s<]+/iy,
  lineBreak: /<br\s*\/?>/iy,
  entity: /&(#\d{1,7}|#x[\da-f]{1,6}|[a-z]{2,8});/iy,
  run: /\*+|_+|~+/y,
} as const;

/** Marks such as `**`, before it is known what they belong to. */
type Run = {
  type: "run";
  char: string;
  length: number;
  canOpen: boolean;
  canClose: boolean;
};
type Piece = MarkdownInline | Run;

/** Letters have a capital. The engine on phones may not know `\p{L}`. */
const isWord = (char = "") =>
  /\w/.test(char) || char.toLowerCase() !== char.toUpperCase();

/** Where the bracket opened at each index closes. One pass, for any input. */
const pairBrackets = (text: string): ReadonlyMap<number, number> => {
  const pairs = new Map<number, number>();
  const open: number[] = [];
  for (let index = 0; index < text.length; index++) {
    if (text[index] === "\\") index++;
    else if (text[index] === "[") open.push(index);
    else if (text[index] === "]") {
      const start = open.pop();
      if (start !== undefined) pairs.set(start, index);
    }
  }
  return pairs;
};

/** Leaves out the end of the sentence around an address. */
const trimBareLink = (address: string): string => {
  let extraBrackets = address.split(")").length - address.split("(").length;
  let end = address.length;
  for (; end > 0; end--) {
    const last = address.charAt(end - 1);
    if (last === ")" && extraBrackets > 0) extraBrackets--;
    else if (!".,;:!?'\"*_~]".includes(last)) break;
  }
  return address.slice(0, end);
};

const splitPieces = (
  text: string,
  depth: number,
  inLink: boolean,
  isPlain: boolean,
): Piece[] => {
  const pieces: Piece[] = [];
  const brackets = pairBrackets(text);
  /** Lengths of backtick runs with no partner further on. */
  const loneTicks = new Set<number>();
  let plain = "";
  let index = 0;
  const flush = () => {
    if (plain) pieces.push({ type: "text", text: plain });
    plain = "";
  };
  const add = (end: number, ...found: Piece[]) => {
    flush();
    pieces.push(...found);
    index = end;
  };
  const addLink = (
    end: number,
    address: string,
    children: MarkdownInline[],
    canBePath = false,
  ) => {
    const href = inLink
      ? null
      : (getSafeHref(address) ?? (canBePath ? getAppPath(address) : null));
    // Without a safe address, the words stay and the link goes.
    if (href) add(end, { type: "link", href, children });
    else add(end, ...children);
  };

  while (index < text.length) {
    const char = text[index] ?? "";
    if (char === "\\") {
      const escape = matchAt(patterns.escape, text, index);
      plain += escape?.[1] ?? char;
      index += escape ? 2 : 1;
      continue;
    }
    if (char === "`") {
      const ticks = matchAt(patterns.ticks, text, index)?.[0] ?? char;
      const start = index + ticks.length;
      const end = loneTicks.has(ticks.length)
        ? -1
        : findTicks(text, start, ticks.length);
      if (end >= 0) {
        const code = text.slice(start, end).replace(/\n/g, " ");
        const isPadded =
          code.startsWith(" ") && code.endsWith(" ") && code.trim() !== "";
        add(end + ticks.length, {
          type: "code",
          text: isPadded ? code.slice(1, -1) : code,
        });
      } else {
        loneTicks.add(ticks.length);
        plain += ticks;
        index = start;
      }
      continue;
    }
    if (char === "[" || (char === "!" && text[index + 1] === "[")) {
      const start = char === "[" ? index : index + 1;
      const end = brackets.get(start);
      const target =
        end === undefined ? null : matchAt(patterns.target, text, end + 1);
      if (end !== undefined && target && depth < maxDepth) {
        const typed = target[1] ?? target[2] ?? "";
        const address = typed.replace(/\\([!-/:-@[-`{-~])/g, "$1");
        // A picture becomes a link to it, so nothing loads by itself.
        // Without a label it shows its address, except in plain text.
        const isSilent = isPlain && char === "!";
        const words = text.slice(start + 1, end) || (isSilent ? "" : address);
        addLink(
          end + 1 + target[0].length,
          address,
          parseInline(words, depth + 1, true, isPlain),
          // Nobody escapes a slash, except to hide where a path goes.
          !/\\[\\/]/.test(typed),
        );
        continue;
      }
    }
    if (char === "<") {
      const link = matchAt(patterns.angleLink, text, index);
      const lineBreak = matchAt(patterns.lineBreak, text, index);
      if (link?.[1]) {
        const words = link[1].replace(/^mailto:/i, "");
        addLink(index + link[0].length, link[1], [
          { type: "text", text: words },
        ]);
        continue;
      }
      if (lineBreak) {
        plain += "\n";
        index += lineBreak[0].length;
        continue;
      }
    }
    if ((char === "h" || char === "H") && !isWord(text[index - 1])) {
      const link = matchAt(patterns.bareLink, text, index);
      const address = link ? trimBareLink(link[0]) : "";
      if (getSafeHref(address)) {
        addLink(index + address.length, address, [
          { type: "text", text: address },
        ]);
        continue;
      }
    }
    if (char === "&") {
      const entity = matchAt(patterns.entity, text, index);
      const decoded = decodeEntity(entity?.[1] ?? "");
      if (entity && decoded !== undefined) {
        plain += decoded;
        index += entity[0].length;
        continue;
      }
    }
    const run = matchAt(patterns.run, text, index)?.[0];
    if (run) {
      const before = text[index - 1];
      const after = text[index + run.length];
      const opens = after !== undefined && !/\s/.test(after);
      const closes = before !== undefined && !/\s/.test(before);
      // In snake_case the line belongs to the word.
      const isUnderscore = char === "_";
      add(index + run.length, {
        type: "run",
        char,
        length: run.length,
        canOpen: opens && !(isUnderscore && isWord(before)),
        canClose: closes && !(isUnderscore && isWord(after)),
      });
      continue;
    }
    plain += char;
    index++;
  }
  flush();
  return pieces;
};

/** Finds the next run of exactly this many backticks. */
const findTicks = (text: string, from: number, length: number): number => {
  let index = text.indexOf("`", from);
  while (index >= 0) {
    const found = matchAt(patterns.ticks, text, index)?.[0].length ?? 1;
    if (found === length) return index;
    index = text.indexOf("`", index + found);
  }
  return -1;
};

const wrap = (
  char: string,
  width: number,
  children: MarkdownInline[],
): MarkdownInline => {
  if (char === "~") return { type: "strike", children };
  if (width === 1) return { type: "emphasis", children };
  const strong: MarkdownInline = { type: "strong", children };
  return width === 2 ? strong : { type: "emphasis", children: [strong] };
};

/** Pairs up the marks. Those without a partner stay as text. */
const resolveRuns = (pieces: readonly Piece[], depth: number) => {
  const nodes: MarkdownInline[] = [];
  const addText = (text: string) => {
    const last = nodes.at(-1);
    if (last?.type === "text")
      nodes[nodes.length - 1] = { type: "text", text: last.text + text };
    else if (text) nodes.push({ type: "text", text });
  };
  /** Marks known to have no partner further on, so long text stays fast. */
  const lonely = new Set<string>();
  const findCloser = (char: string, width: number, from: number): number => {
    const key = `${char}${width}`;
    if (lonely.has(key)) return -1;
    for (let at = from; at < pieces.length; at++) {
      const piece = pieces[at];
      if (
        piece?.type === "run" &&
        piece.char === char &&
        piece.canClose &&
        // Three marks can close one or two and leave the rest inside.
        (piece.length === width || (piece.length === 3 && char !== "~"))
      )
        return at;
    }
    lonely.add(key);
    return -1;
  };

  for (let index = 0; index < pieces.length; index++) {
    const piece = pieces[index];
    if (!piece) continue;
    if (piece.type === "text") {
      addText(piece.text);
      continue;
    }
    if (piece.type !== "run") {
      nodes.push(piece);
      continue;
    }
    const { char, length } = piece;
    const widths =
      char === "~" ? [length] : length === 3 ? [3, 2, 1] : [length];
    const isMark = piece.canOpen && length <= (char === "~" ? 2 : 3);
    // With "***a** b*" the mark that closes last goes around the other.
    const best = (isMark && depth < maxDepth ? widths : [])
      .map((width) => ({ width, at: findCloser(char, width, index + 1) }))
      .filter(({ at }) => at >= 0)
      .reduce<{ width: number; at: number } | null>(
        (top, next) => (top && top.at >= next.at ? top : next),
        null,
      );
    const closer = best && pieces[best.at];
    if (!best || closer?.type !== "run") {
      addText(char.repeat(length));
      continue;
    }
    const rest = (count: number): Run[] =>
      count > 0
        ? [{ type: "run", char, length: count, canOpen: true, canClose: true }]
        : [];
    const inner = [
      ...rest(length - best.width),
      ...pieces.slice(index + 1, best.at),
      ...rest(closer.length - best.width),
    ];
    nodes.push(wrap(char, best.width, resolveRuns(inner, depth + 1)));
    index = best.at;
  }
  return nodes;
};

export const parseInline = (
  text: string,
  depth = 0,
  inLink = false,
  /** Leaves out the address of a picture without a label. */
  isPlain = false,
): MarkdownInline[] =>
  resolveRuns(splitPieces(text, depth, inLink, isPlain), depth);

/** Only the words, without any marks. */
export const toPlainText = (nodes: readonly MarkdownInline[]): string =>
  nodes
    .map((node) =>
      "children" in node ? toPlainText(node.children) : node.text,
    )
    .join("");

const isBlank = (line: string) => line.trim() === "";
const getIndent = (line: string) => line.length - line.trimStart().length;
const linePatterns = {
  fence: /^ *(?:(`{3,})([^`]*)|(~{3,})(.*))$/,
  heading: /^ {0,3}(#{1,6})(?=\s|$)(.*)$/,
  rule: /^ {0,3}([-*_])(?: *\1){2,} *$/,
  quote: /^ {0,3}> ?(.*)$/,
  item: /^( *)([-*+]|\d{1,9}[.)])(?:( +)(.*)|)$/,
  underline: /^ {0,3}(={2,}|-{2,}) *$/,
  task: /^\[([ xX])\] +(.*)$/,
} as const;

const splitRow = (line: string): string[] => {
  const row = line.trim().replace(/^\|/, "");
  const cells = [""];
  for (let index = 0; index < row.length; index++) {
    const char = row[index] ?? "";
    const isEscaped = char === "\\" && row[index + 1] === "|";
    if (char === "|") cells.push("");
    else cells[cells.length - 1] += isEscaped ? "|" : char;
    if (isEscaped) index++;
  }
  if (cells.length > 1 && isBlank(cells.at(-1) ?? "")) cells.pop();
  return cells.map((cell) => cell.trim());
};

/** The columns when these two lines start a table, or null. */
const getTableStart = (line: string, next: string | undefined) => {
  if (!line.includes("|") || !next?.includes("-")) return null;
  const marks = splitRow(next);
  if (!marks.every((mark) => /^:?-+:?$/.test(mark))) return null;
  const header = splitRow(line);
  if (header.length !== marks.length) return null;
  const align = marks.map((mark): MarkdownAlign | undefined => {
    if (mark.endsWith(":")) return mark.startsWith(":") ? "center" : "right";
    return mark.startsWith(":") ? "left" : undefined;
  });
  return { header, align };
};

/** Whether a line ends the paragraph before it. */
const startsBlock = (line: string, next: string | undefined): boolean => {
  const item = linePatterns.item.exec(line);
  return (
    linePatterns.fence.test(line) ||
    linePatterns.heading.test(line) ||
    linePatterns.rule.test(line) ||
    linePatterns.quote.test(line) ||
    // A sentence can go on with "2024." or a dash, so those need more.
    (item !== null && Boolean(item[4]) && /^(?:[-*+]|1[.)])$/.test(item[2]!)) ||
    getTableStart(line, next) !== null
  );
};

const parseBlocks = (
  lines: readonly string[],
  depth: number,
  isPlain: boolean,
): MarkdownBlock[] => {
  const readInline = (text: string) => parseInline(text, 0, false, isPlain);
  const paragraph = (text: string): MarkdownBlock => ({
    type: "paragraph",
    children: readInline(text),
  });
  if (depth >= maxDepth) return [paragraph(lines.join("\n").trim())];
  const blocks: MarkdownBlock[] = [];
  let index = 0;
  const at = (offset = 0) => lines[index + offset];

  const takeCode = (indent: number, fence: string, language: string) => {
    const code: string[] = [];
    for (index++; index < lines.length; index++) {
      const line = at() ?? "";
      const end = line.trim();
      if (
        end.length >= fence.length &&
        end === fence.charAt(0).repeat(end.length)
      ) {
        index++;
        break;
      }
      code.push(line.slice(Math.min(indent, getIndent(line))));
    }
    blocks.push({ type: "code", language, text: code.join("\n") });
  };

  const takeQuote = () => {
    const quoted: string[] = [];
    for (; index < lines.length; index++) {
      const line = at() ?? "";
      const inner = linePatterns.quote.exec(line)?.[1];
      // People often mark only the first line of a paragraph.
      const goesOn =
        !isBlank(line) &&
        !isBlank(quoted.at(-1) ?? "") &&
        !startsBlock(line, at(1));
      if (inner === undefined && !goesOn) break;
      quoted.push(inner ?? line);
    }
    blocks.push({
      type: "quote",
      blocks: parseBlocks(quoted, depth + 1, isPlain),
    });
  };

  const takeList = (first: RegExpExecArray) => {
    const base = first[1]!.length;
    const isNumbered = /\d/.test(first[2]!);
    const items: { lines: string[]; indent: number }[] = [];
    while (index < lines.length) {
      const line = at() ?? "";
      const item = linePatterns.rule.test(line)
        ? null
        : linePatterns.item.exec(line);
      const current = items.at(-1);
      const indent = getIndent(line);
      if (isBlank(line)) {
        let blanks = 1;
        while (isBlank(at(blanks) ?? "x")) blanks++;
        const next = at(blanks) ?? "";
        const nextItem = linePatterns.item.exec(next);
        const isSibling =
          nextItem !== null && /\d/.test(nextItem[2]!) === isNumbered;
        if (getIndent(next) < base + 2 && !isSibling) break;
        current?.lines.push("");
        index += blanks;
        continue;
      }
      // Two spaces are enough to nest, also under a number, as people type it.
      if (current && indent >= Math.min(current.indent, base + 2))
        current.lines.push(line.slice(Math.min(indent, current.indent)));
      else if (item && /\d/.test(item[2]!) === isNumbered) {
        const gap = item[3]?.length ?? 1;
        items.push({
          lines: [item[4] ?? ""],
          indent: indent + item[2]!.length + (gap > 4 ? 1 : gap),
        });
      } else if (
        current &&
        !item &&
        !isBlank(current.lines.at(-1) ?? "") &&
        !startsBlock(line, at(1))
      )
        current.lines.push(line.trimStart());
      else break;
      index++;
    }
    blocks.push({
      type: "list",
      start: isNumbered ? parseInt(first[2]!, 10) : null,
      items: items.map(({ lines: [head = "", ...more] }) => {
        const task = linePatterns.task.exec(head);
        return {
          checked: task ? task[1] !== " " : null,
          blocks: parseBlocks([task?.[2] ?? head, ...more], depth + 1, isPlain),
        };
      }),
    });
  };

  const takeTable = (
    header: readonly string[],
    align: MarkdownTable["align"],
  ) => {
    const rows: MarkdownInline[][][] = [];
    for (index += 2; index < lines.length; index++) {
      const line = at() ?? "";
      if (isBlank(line) || startsBlock(line, undefined)) break;
      const cells = splitRow(line);
      rows.push(header.map((_, column) => readInline(cells[column] ?? "")));
    }
    blocks.push({
      type: "table",
      align,
      header: header.map((cell) => readInline(cell)),
      rows,
    });
  };

  const heading = (level: number, text: string): MarkdownBlock => ({
    type: "heading",
    level: Math.min(level, 4) as 1 | 2 | 3 | 4,
    children: readInline(text),
  });

  const takeParagraph = () => {
    const text: string[] = [];
    do {
      // Two spaces at the end only mean a new line, which it already is.
      text.push((at() ?? "").trim());
      index++;
      const underline = linePatterns.underline.exec(at() ?? "")?.[1];
      if (underline) {
        index++;
        blocks.push(
          heading(underline.startsWith("=") ? 1 : 2, text.join("\n")),
        );
        return;
      }
    } while (
      index < lines.length &&
      !isBlank(at() ?? "") &&
      !startsBlock(at() ?? "", at(1))
    );
    blocks.push(paragraph(text.join("\n")));
  };

  while (index < lines.length) {
    const line = at() ?? "";
    const fence = linePatterns.fence.exec(line);
    const title = linePatterns.heading.exec(line);
    const item = linePatterns.item.exec(line);
    const table = getTableStart(line, at(1));
    if (isBlank(line)) index++;
    else if (fence) {
      const info = (fence[2] ?? fence[4] ?? "").trim();
      const language = info.split(/\s/)[0] ?? "";
      takeCode(getIndent(line), fence[1] ?? fence[3] ?? "", language);
    } else if (title) {
      const text = title[2]!.trim().replace(/(^|\s)#+$/, "");
      blocks.push(heading(title[1]!.length, text.trim()));
      index++;
    } else if (linePatterns.rule.test(line)) {
      blocks.push({ type: "rule" });
      index++;
    } else if (linePatterns.quote.test(line)) takeQuote();
    else if (item) takeList(item);
    else if (table) takeTable(table.header, table.align);
    else takeParagraph();
  }
  return blocks;
};

const splitLines = (source: string): string[] =>
  source.replace(/\t/g, "    ").split(/\r\n?|\n/);

/**
 * Reads the Markdown people write in comments and descriptions. Any text gives a
 * result: what is not Markdown stays as it was typed. HTML is never run, and line
 * breaks are kept, as in a GitHub comment.
 */
export const parseMarkdown = (source: string): MarkdownBlock[] =>
  parseBlocks(splitLines(source), 0, false);

const blockToText = (block: MarkdownBlock): string => {
  switch (block.type) {
    case "heading":
    case "paragraph":
      return toPlainText(block.children);
    case "code":
      return block.text;
    case "quote":
      return blocksToText(block.blocks);
    case "list":
      return block.items
        .map((item, index) => {
          const text = blocksToText(item.blocks, "\n");
          // A number is content: "2024. A good year" has to keep its year.
          return block.start === null
            ? text
            : `${block.start + index}. ${text}`;
        })
        .join("\n");
    case "rule":
      return "";
    case "table":
      return [block.header, ...block.rows]
        .map((row) =>
          row
            .map((cell) => toPlainText(cell).replace(/\s+/g, " ").trim())
            .join("\t")
            .trimEnd(),
        )
        .filter((row) => row !== "")
        .join("\n");
  }
};

const blocksToText = (
  blocks: readonly MarkdownBlock[],
  separator = "\n\n",
): string =>
  blocks
    .map(blockToText)
    .filter((text) => text.trim() !== "")
    .join(separator);

/**
 * The words of Markdown without its marks, for exports, subtitles and previews. Links and
 * pictures leave their label, and a picture without one leaves nothing. Numbered lists keep their numbers. A table gives one line
 * per row, with a tab between cells. For a single line, also replace `/\s+/g` with a space.
 */
export const markdownToPlainText = (source: string): string =>
  blocksToText(parseBlocks(splitLines(source), 0, true)).trim();
