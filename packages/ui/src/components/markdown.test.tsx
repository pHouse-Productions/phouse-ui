// @vitest-environment happy-dom
import { Linking, Platform } from "react-native";
import { describe, expect, it, vi } from "vitest";
import { MarkdownView, UIProvider, type MarkdownViewProps } from "../index";
import "../testing/globals";
import { getRole, wait } from "../testing/queries";
import { press, render } from "../testing/render";
import { getSafeHref, parseInline, parseMarkdown } from "./markdownModel";

const text = (value: string) => ({ type: "text", text: value });
const mount = (value: string | null, props?: Partial<MarkdownViewProps>) =>
  render(
    <UIProvider reducedMotion>
      <MarkdownView value={value} {...props} />
    </UIProvider>,
  ).container;

describe("parseInline", () => {
  it("nests marks, also when three stand together", () => {
    const strong = (...children: object[]) => ({ type: "strong", children });
    const emphasis = (...children: object[]) => ({
      type: "emphasis",
      children,
    });
    expect(parseInline("a **b *c*** d")).toEqual([
      text("a "),
      strong(text("b "), emphasis(text("c"))),
      text(" d"),
    ]);
    expect(parseInline("***a** b*")).toEqual([
      emphasis(strong(text("a")), text(" b")),
    ]);
    expect(parseInline("***a* b**")).toEqual([
      strong(emphasis(text("a")), text(" b")),
    ]);
    expect(parseInline("~~old~~ `a * b`")).toEqual([
      { type: "strike", children: [text("old")] },
      text(" "),
      { type: "code", text: "a * b" },
    ]);
  });

  it.each([
    "2 * 3 * 4",
    "snake_case_name",
    "**open",
    "[label] and [x](",
    "`tick",
    "<b>bold</b>",
    "~ about ~",
    "&unknown; & more",
  ])("leaves %s as it was typed", (value) => {
    expect(parseInline(value)).toEqual([text(value)]);
  });

  it("reads escapes and entities", () => {
    expect(parseInline("\\*a\\* &lt;b&gt; &#x20;c")).toEqual([
      text("*a* <b>  c"),
    ]);
  });

  it("links addresses without the sentence around them", () => {
    expect(
      parseInline("See https://a.co/x_y_(z), or <mailto:a@b.co>."),
    ).toEqual([
      text("See "),
      {
        type: "link",
        href: "https://a.co/x_y_(z)",
        children: [text("https://a.co/x_y_(z)")],
      },
      text(", or "),
      { type: "link", href: "mailto:a@b.co", children: [text("a@b.co")] },
      text("."),
    ]);
  });

  it("keeps only the words of a link that is not safe", () => {
    expect(parseInline("[run](javascript:alert(1)) ![x](data:a,b)")).toEqual([
      text("run x"),
    ]);
    for (const address of [
      "JavaScript:alert(1)",
      "java\nscript:alert(1)",
      "file:///etc/passwd",
      "//evil.example",
      "/issue/1",
      "https://a.co/\u0001",
    ])
      expect(getSafeHref(address)).toBeNull();
    expect(getSafeHref(" HTTPS://a.co ")).toBe("HTTPS://a.co");
  });
});

describe("parseMarkdown", () => {
  it("nests lists, keeps numbers and reads tasks", () => {
    const [list] = parseMarkdown(
      "3. First\n   more\n  - [x] Done\n  - [ ] Open\n\n4. Second",
    );
    expect(list).toMatchObject({
      type: "list",
      start: 3,
      items: [
        {
          checked: null,
          blocks: [
            { type: "paragraph", children: [text("First\nmore")] },
            { type: "list", items: [{ checked: true }, { checked: false }] },
          ],
        },
        { blocks: [{ children: [text("Second")] }] },
      ],
    });
  });

  it("keeps code as it is, also without an end", () => {
    expect(parseMarkdown("```ts title\nconst a = `*b*`;\n\n  # no")).toEqual([
      { type: "code", language: "ts", text: "const a = `*b*`;\n\n  # no" },
    ]);
  });

  it("fits table rows to the header", () => {
    const [table] = parseMarkdown(
      "| Name | Cost |\n| :-- | --: |\n| a \\| b |\n| c | 2 | 3 |",
    );
    expect(table).toMatchObject({
      type: "table",
      align: ["left", "right"],
      rows: [
        [[text("a | b")], []],
        [[text("c")], [text("2")]],
      ],
    });
  });

  it("reads headings, rules and quotes apart from plain text", () => {
    const types = parseMarkdown(
      "# One #\nTwo\n===\n#nope\n\n---\n> quote\ngoes on\n\n###### Six",
    ).map((block) =>
      block.type === "heading" ? `h${block.level}` : block.type,
    );
    expect(types).toEqual(["h1", "h1", "paragraph", "rule", "quote", "h4"]);
  });

  it("finishes quickly on text made to be slow", () => {
    const start = performance.now();
    for (const part of [
      "*a ",
      "*a* ",
      "[",
      "[a](",
      "> ",
      "`",
      "- ",
      "_a__b",
      "<",
      "a|",
    ])
      parseMarkdown(part.repeat(20_000));
    expect(performance.now() - start).toBeLessThan(4000);
  });
});

describe("MarkdownView", () => {
  it("draws nothing without text, and never makes elements from HTML", () => {
    expect(mount(null).textContent).toBe("");
    expect(mount(" \n ").textContent).toBe("");
    const html = mount('<img src=x onerror="alert(1)"> plain');
    expect(html.querySelector("img")).toBeNull();
    expect(html.textContent).toContain("<img src=x");
  });

  it("gives screen readers headings, lists and tables", () => {
    const page = mount("#### Plan\n\n- [x] Pack\n\n|A|B|\n|-|-|\n|1|2|");
    expect(getRole("heading", "Plan").getAttribute("aria-level")).toBe("4");
    expect(getRole("img", "Done")).toBeTruthy();
    expect(page.querySelectorAll('[role="columnheader"]')).toHaveLength(2);
    expect(page.querySelectorAll('[role="cell"]')).toHaveLength(2);
  });

  it("opens links in a new tab, or hands them to onLinkPress", () => {
    const link = mount("[Docs](https://a.co)").querySelector("a");
    expect(link?.getAttribute("href")).toBe("https://a.co");
    expect(link?.getAttribute("target")).toBe("_blank");
    expect(link?.getAttribute("rel")).toContain("noopener");

    const onLinkPress = vi.fn();
    press(mount("[Docs](https://a.co)", { onLinkPress }).querySelector("a"));
    expect(onLinkPress).toHaveBeenCalledExactlyOnceWith("https://a.co");
  });

  it("asks the system to open a link on a phone, and survives a no", async () => {
    Platform.OS = "ios";
    const openURL = vi.spyOn(Linking, "openURL").mockRejectedValue("no app");
    mount("[Mail](mailto:a@b.co)");
    press(getRole("link", "Mail"));
    await wait();
    expect(openURL).toHaveBeenCalledExactlyOnceWith("mailto:a@b.co");
    openURL.mockRestore();
  });

  it("copies code through the app's clipboard", async () => {
    const writeText = vi.fn().mockResolvedValue(true);
    render(
      <UIProvider clipboard={{ writeText }}>
        <MarkdownView value={"```sh\npnpm test\n```"} />
      </UIProvider>,
    );
    press(getRole("button", "Copy"));
    await wait();
    expect(writeText).toHaveBeenCalledExactlyOnceWith("pnpm test");
    expect(getRole("button", "Copied")).toBeTruthy();
  });
});
