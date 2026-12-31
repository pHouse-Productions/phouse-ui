import { describe, expect, it } from "vitest";
import {
  getAppPath,
  getSafeHref,
  markdownToPlainText,
  parseInline,
  parseMarkdown,
} from "./markdownModel";
import {
  getMarkdownTableLayout,
  getNumericColumns,
  type TextMetrics,
} from "./markdownTable";

describe("markdownToPlainText", () => {
  it.each([
    ["## Bay *door* 4 ##", "Bay door 4"],
    ["Title\n===", "Title"],
    ["**bold** _it_ ***both*** ~~old~~", "bold it both old"],
    ["Run `a * b` now", "Run a * b now"],
    ["```ts\nconst a = 1;\n  # no\n```", "const a = 1;\n  # no"],
    ["> quoted\n> > twice", "quoted\n\ntwice"],
    ["[Docs](https://a.co?q=1) and [Job](/jobs/1)", "Docs and Job"],
    ["[run](javascript:alert(1))", "run"],
    ["![](https://a.co/logo.png)", ""],
    ["![](javascript:alert(1))", ""],
    ["Before ![](/a.png) after", "Before  after"],
    ["| ![](https://a.co/x.png) | b |\n|-|-|\n> - ![](x.png)", "b"],
    ["[](https://a.co)", "https://a.co"],
    ["![Front door](https://a.co/x.png)", "Front door"],
    ["- one\n- [x] two\n  - three", "one\ntwo\nthree"],
    ["3. First\n4. Second", "3. First\n4. Second"],
    ["above\n\n---\n\nbelow", "above\n\nbelow"],
    ["one<br>two<br />three", "one\ntwo\nthree"],
    ["Tom &amp; Ann", "Tom & Ann"],
    ["", ""],
    [" \n---\n ", ""],
  ])("turns %j into %j", (source, text) => {
    expect(markdownToPlainText(source)).toBe(text);
  });

  it("gives a table one line per row, without its pipes", () => {
    expect(
      markdownToPlainText(
        "| Job | Cost |\n| --- | ---: |\n| **Museum**<br>Annex | $1,250.00 |\n| | |\n| Tower | |",
      ),
    ).toBe("Job\tCost\nMuseum Annex\t$1,250.00\nTower");
  });

  it.each([
    "5 * 3",
    "2 * 3 * 4",
    "snake_case and other_snake_case",
    "$100.00",
    "2024. A good year",
    "a | b",
    "Unit #5, ~3 days",
    "2 < 3 && 4 > 1",
  ])("keeps %j", (text) => {
    expect(markdownToPlainText(text)).toBe(text);
  });
});

describe("getAppPath", () => {
  it.each(["/", "/clients/12", "/a_b?next=//x#top", " /jobs/1 "])(
    "takes %j",
    (path) => expect(getAppPath(path)).toBe(path.trim()),
  );

  it.each([
    "//evil.example",
    "/\\evil.example",
    "\\/evil.example",
    "\\\\evil.example",
    "/a\\b",
    "/a b",
    "/a\tb",
    "/\u0000a",
    "/\u007f",
    "/.//evil.example",
    "jobs/1",
    "../jobs",
    "https://a.co",
    "javascript:alert(1)",
    "",
  ])("refuses %j", (path) => expect(getAppPath(path)).toBeNull());

  it("is not fooled by escapes in a link", () => {
    for (const address of [
      "\\/evil.example",
      "/\\/evil.example",
      "\\/\\/evil.example",
      "/\\\\evil.example",
      "//evil.example",
    ])
      expect(parseInline(`[a](${address})`)).toEqual([
        { type: "text", text: "a" },
      ]);
    // Web addresses stay as strict as they were.
    expect(getSafeHref("/jobs/1")).toBeNull();
  });
});

const table = (source: string) => {
  const [block] = parseMarkdown(source);
  if (block?.type !== "table") throw new Error("Not a table.");
  return block;
};
const money = table(`| Project | Contract Value | Billed to Date | Actual Cost |
| --- | --- | --- | --- |
| Newark Museum Annex | $240,000.00 | $0.00 | $138,400.00 |
| Vesuvio Medical Wing | $480,000.00 | $144,000.00 | $132,845.00 |
| Waterfront Tower | $1,250,000.00 | $625,000.00 | $958,366.75 |
| **Total** | **$1,970,000.00** | **$769,000.00** | **$1,229,711.75** |`);
const layoutOf = (
  given: typeof money,
  text: TextMetrics = { fontSize: 12 },
  isOwnCell?: (row: number, column: number) => boolean,
) =>
  getMarkdownTableLayout({
    table: given,
    numeric: getNumericColumns(given),
    isOwnCell,
    headerText: text,
    cellText: text,
    cellPadding: 12,
    frame: 2,
  });

describe("table columns", () => {
  it("tells no colons from colons on the left", () => {
    expect(table("|a|b|c|d|\n|---|:---|:---:|---:|").align).toEqual([
      undefined,
      "left",
      "center",
      "right",
    ]);
  });

  it("finds the columns that hold only figures", () => {
    const columns = (...cells: string[]) =>
      getNumericColumns(
        table(`|${cells.map(() => "h|").join("")}
|${cells.map(() => "-|").join("")}
|${cells.join("|")}|
|${cells.map(() => " — |").join("")}`),
      );
    const figures =
      "3;-3;−4.5;$1,250.00;-$5;($1,200.00);40%;7.5 %;12 h;€1.250,00;12,50 €;CA$5;USD 40;40 USD;$1.2M;**$9**;(5%);$ -5;+5;.5;1234;1,234,567.8;₹1,00,000;$12 USD;USD $12;$1.2M CAD;3x".split(
        ";",
      );
    expect(columns(...figures)).toEqual(figures.map(() => true));
    const words =
      "(123;123);((5));(-5);();123,;1,2,3;1,2345;1234,567;,123;+-5;-$-5;--5;$12$;$$12;€12 €;$;%;Dec 24;2026-12-24;24.12.2026;1.2.3;555 1234;A-12;12 Main St;—;3 / 5".split(
        ";",
      );
    expect(columns(...words)).toEqual(words.map(() => false));
  });

  it("fits four columns of money in 367px, with every figure on one line", () => {
    const { columns, minWidth } = layoutOf(money);
    expect(minWidth).toBeLessThanOrEqual(367);
    // $1,229,711.75 is 87.4px wide in Inter, next to 12px of padding.
    expect(columns[1]?.min).toBeGreaterThanOrEqual(99.4);
    expect(columns[3]?.min).toBeGreaterThanOrEqual(99.4);
    expect(columns[0]?.natural).toBeGreaterThan(columns[0]?.min ?? 0);
  });

  it("asks for more room with larger or wider letters", () => {
    const { minWidth } = layoutOf(money);
    expect(layoutOf(money, { fontSize: 14 }).minWidth).toBeGreaterThan(367);
    for (const wider of [
      { isMono: true },
      { isUppercase: true },
      { isBold: true },
      { letterSpacing: 1 },
    ])
      expect(
        layoutOf(money, { fontSize: 12, ...wider }).minWidth,
      ).toBeGreaterThan(minWidth);
  });

  it("never wraps a cell the app draws, and breaks very long words", () => {
    const given = table("|S|U|\n|-|-|\n|Waiting for parts|" + "x".repeat(99));
    const [plain, long] = layoutOf(given).columns;
    const [own] = layoutOf(
      given,
      undefined,
      (_, column) => column === 0,
    ).columns;
    expect(own?.min).toBeGreaterThan((plain?.natural ?? 0) + 20);
    expect(long?.min).toBe(112);
  });
});
