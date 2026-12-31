// @vitest-environment happy-dom
import { act } from "react";
import { Linking, Platform } from "react-native";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  Badge,
  createTheme,
  markdownToPlainText,
  MarkdownView,
  UIProvider,
  type MarkdownConfig,
  type MarkdownTableCell,
  type MarkdownViewProps,
} from "../index";
import "../testing/globals";
import {
  getRole,
  getTestId,
  queryRole,
  queryTestId,
  wait,
} from "../testing/queries";
import { press, pressKey, render, reportWidth } from "../testing/render";
import { getLinkHost, revealHidden } from "./markdownLink";

const mount = async (
  value: string,
  props?: Partial<MarkdownViewProps>,
  markdown?: MarkdownConfig,
) => {
  const { container } = render(
    <UIProvider reducedMotion markdown={markdown}>
      <MarkdownView value={value} testID="view" {...props} />
    </UIProvider>,
  );
  await wait();
  return container;
};
const open = vi.fn();
beforeEach(() => {
  open.mockReset();
  vi.spyOn(window, "open").mockImplementation(open);
});
const title = "Open external link?";
const url = "https://bank.com@evil.example/pay?token=abc&to=me";

describe('links="confirm"', () => {
  it("shows the website and the full address, and opens it inside the click", async () => {
    const view = await mount(`[Bank](${url})`, { links: "confirm" });
    // Without an address of its own, the browser has nothing to open early.
    expect(view.querySelector("a, [href]")).toBeNull();
    press(getRole("link", "Bank"));
    await wait();
    expect(open).not.toHaveBeenCalled();
    const dialog = getRole("alertdialog", title);
    expect(getTestId("markdown-link-host").textContent).toBe("evil.example");
    expect(getTestId("markdown-link-url").textContent).toBe(url);
    expect(dialog.textContent).toContain(
      "You're leaving this app. Only open links you trust.",
    );
    // Without `act`, nothing that waits has run yet.
    let callsInClick = 0;
    act(() => {
      getRole("button", "Open link").click();
      callsInClick = open.mock.calls.length;
    });
    expect(callsInClick).toBe(1);
    expect(open).toHaveBeenCalledExactlyOnceWith(
      url,
      "_blank",
      "noopener,noreferrer",
    );
    await wait(50);
    expect(queryRole("alertdialog", title)).toBeUndefined();
  });

  it("does nothing on Cancel, and asks again next time", async () => {
    await mount(`[Bank](${url})`, { links: "confirm" });
    for (let time = 0; time < 2; time++) {
      press(getRole("link", "Bank"));
      await wait();
      press(getRole("button", "Cancel"));
      await wait(50);
      expect(queryRole("alertdialog", title)).toBeUndefined();
    }
    expect(open).not.toHaveBeenCalled();
  });

  it("stops the click, also with a key held, and answers to Enter", async () => {
    await mount("https://a.co", { links: "confirm" });
    const link = getRole("link", "https://a.co");
    const click = new MouseEvent("click", {
      bubbles: true,
      cancelable: true,
      ctrlKey: true,
    });
    act(() => void link.dispatchEvent(click));
    expect(click.defaultPrevented).toBe(true);
    await wait();
    press(getRole("button", "Cancel"));
    await wait(50);
    expect(link.tabIndex).toBe(0);
    pressKey("Enter", link);
    await wait();
    expect(getRole("alertdialog", title)).toBeTruthy();
    expect(open).not.toHaveBeenCalled();
  });

  it("names who an email goes to, and leaves no empty tab", async () => {
    const mail = "mailto:ana%40a.co?bcc=x@evil.example&body=hi";
    await mount(`[Ana](${mail})`, { links: "confirm" });
    press(getRole("link", "Ana"));
    await wait();
    expect(getTestId("markdown-link-host").textContent).toBe(
      "ana@a.co, x@evil.example",
    );
    expect(getTestId("markdown-link-url").textContent).toBe(mail);
    press(getRole("button", "Open link"));
    expect(open.mock.calls).toEqual([[mail, "_self"]]);
  });

  it("lets people select the words without asking", async () => {
    await mount("[Docs](https://a.co)", { links: "confirm" });
    const link = getRole("link", "Docs");
    window.getSelection()?.selectAllChildren(link);
    expect(window.getSelection()?.toString()).toBe("Docs");
    press(link);
    await wait();
    expect(queryRole("alertdialog", title)).toBeUndefined();
    window.getSelection()?.removeAllRanges();
    press(link);
    await wait();
    expect(getRole("alertdialog", title)).toBeTruthy();
  });

  it("asks on a phone too", async () => {
    await mount("[Docs](https://a.co/x)", { links: "confirm" });
    Platform.OS = "ios";
    const openURL = vi.spyOn(Linking, "openURL").mockRejectedValue("no app");
    press(getRole("link", "Docs"));
    await wait();
    expect(openURL).not.toHaveBeenCalled();
    press(getRole("button", "Open link"));
    expect(openURL).toHaveBeenCalledExactlyOnceWith("https://a.co/x");
    expect(open).not.toHaveBeenCalled();
    openURL.mockRestore();
    await wait();
  });

  it("opens a path in the app at once, and gives it no other address", async () => {
    const onLinkPress = vi.fn();
    const view = await mount("[Client](/clients/12) [Out](https://a.co)", {
      links: "confirm",
      onLinkPress,
    });
    press(view.querySelector("a"));
    expect(onLinkPress).toHaveBeenCalledExactlyOnceWith("/clients/12");
    expect(queryRole("alertdialog", title)).toBeUndefined();
    press(getRole("link", "Out"));
    await wait();
    press(getRole("button", "Open link"));
    expect(open).toHaveBeenCalledOnce();
    expect(onLinkPress).toHaveBeenCalledOnce();
    await wait();
  });
});

describe("the links setting", () => {
  const source = "[Docs](https://a.co) [Job](/jobs/1)";

  it("opens by default, and the view wins over UIProvider", async () => {
    const link = (await mount(source)).querySelector("a");
    expect(link?.getAttribute("target")).toBe("_blank");
    const own = await mount(source, { links: "all" }, { links: "none" });
    expect(own.querySelectorAll("a")).toHaveLength(1);
    const shared = await mount(source, {}, { links: "confirm" });
    expect(shared.querySelector("a")).toBeNull();
    expect(shared.querySelectorAll('[role="link"]')).toHaveLength(1);
  });

  it("leaves only words with none, also of a path", async () => {
    const onLinkPress = vi.fn();
    const view = await mount(source, { links: "none", onLinkPress });
    expect(view.querySelector("a, [role=link]")).toBeNull();
    expect(getTestId("view").textContent).toBe("Docs Job");
  });

  it.each(["all", "confirm", "none"] as const)(
    "blocks unsafe addresses with %s",
    async (links) => {
      const view = await mount(
        [
          "javascript:alert(1)",
          "data:text/html,x",
          "file:///etc/passwd",
          "//evil.example",
          "\\/evil.example",
          "/\\evil.example",
          "<java\u0001script:alert(1)>",
        ]
          .map((address) => `[x](${address})`)
          .join(" "),
        { links, onLinkPress: vi.fn() },
      );
      expect(view.querySelector("a, [role=link]")).toBeNull();
    },
  );
});

describe("paths in the app", () => {
  it("are links only with onLinkPress, and never open a tab", async () => {
    const plain = await mount("[Job](/jobs/1)");
    expect(plain.querySelector("a, [role=link]")).toBeNull();
    const onLinkPress = vi.fn();
    const view = await mount("[Job](/jobs/1)", {}, { onLinkPress });
    const link = view.querySelector("a");
    expect(link?.getAttribute("href")).toBe("/jobs/1");
    expect(link?.hasAttribute("target")).toBe(false);
    const click = new MouseEvent("click", { bubbles: true, cancelable: true });
    act(() => void link?.dispatchEvent(click));
    expect(click.defaultPrevented).toBe(true);
    expect(onLinkPress).toHaveBeenCalledExactlyOnceWith("/jobs/1");
  });
});

describe("where a link goes", () => {
  it.each([
    ["https://good.example\\@evil.example/x", "good.example"],
    ["https:///evil.example/x", "evil.example"],
    ["HTTPS://A.co:8080/x@y", "a.co"],
    ["https://u:p@evil.example?x=@good.example", "evil.example"],
  ])("reads %s the way a browser does", (href, host) => {
    expect(getLinkHost(href)).toBe(host);
    Platform.OS = "ios";
    expect(getLinkHost(href)).toBe(host);
  });

  it.each([
    ["https://\u0430pple.com/x", "xn--pple-43d.com"],
    ["https://\u0410PPLE.com", "xn--pple-43d.com"],
    // No browser can open this one, so its own answer is missing.
    ["https://\u0430pple.com:999999/", "xn--pple-43d.com"],
    ["https://%D0%B0pple.com/", "xn--pple-43d.com"],
    ["https://good.example\uff0f@\u0430pple.com", "xn--pple-43d.com"],
    ["https://m\u00fcnchen\u3002example/", "xn--mnchen-3ya.example"],
    ["https://a\uff0eb\uff61example", "a.b.example"],
    ["https://\u4f8b\u3048.\u30c6\u30b9\u30c8", "xn--r8jz45g.xn--zckzah"],
    ["https://\ud83d\ude00.example", "xn--e28h.example"],
    ["https://ev\u00adil.example", "evil.example"],
    ["https://evil.example\uff0f.good.example", "evil.example"],
    ["https://good.example\uff20evil.example", "evil.example"],
    ["mailto:pay@\u0430pple.com", "pay@xn--pple-43d.com"],
    [
      "mailto:a@b.co,pay%40%D0%B0pple.com?%62cc=c@\u0430pple.com#x",
      "a@b.co, pay@xn--pple-43d.com, c@xn--pple-43d.com",
    ],
    ["mailto:a@b.co#?to=c@d.co", "a@b.co"],
    ["mailto:?subject=Hi", "Email"],
    ["https://?x", "https://?x"],
  ])("reveals %j on the web and on phones", (href, host) => {
    expect(getLinkHost(href)).toBe(host);
    Platform.OS = "ios";
    expect(getLinkHost(href)).toBe(host);
  });

  it("shows hidden characters as codes", () => {
    expect(revealHidden("https://a.co/\u202egnp.exe\u200b")).toBe(
      "https://a.co/%E2%80%AEgnp.exe%E2%80%8B",
    );
  });
});

const userSelect = (element: Element | null | undefined) =>
  element ? getComputedStyle(element).userSelect : undefined;

describe("selectable text", () => {
  const source =
    "# Title\n\nSome [link](https://a.co)\n\n- item\n\n|h|\n|-|\n|cell|";
  const blocksOf = (view: HTMLElement) =>
    ["Title", "Some link", "item", "h", "cell"].map((text) =>
      [...view.querySelectorAll('[dir="auto"]')].find(
        (element) => element.textContent === text,
      ),
    );

  it("is on by default, next to links that still open", async () => {
    const onLinkPress = vi.fn();
    const view = await mount(source, { onLinkPress });
    expect(blocksOf(view).map(userSelect)).toEqual(Array(5).fill("text"));
    press(view.querySelector("a"));
    expect(onLinkPress).toHaveBeenCalledOnce();

    const asking = await mount(source, { links: "confirm" });
    press(asking.querySelector('[role="link"]'));
    await wait();
    expect(getRole("alertdialog", title)).toBeTruthy();
  });

  it("can be off", async () => {
    const view = await mount(source, { selectable: false });
    expect(blocksOf(view).map(userSelect)).toEqual(Array(5).fill("none"));
  });
});

it("shares markdownToPlainText with the main entry", () => {
  expect(markdownToPlainText("**a**")).toBe("a");
});

describe("tables", () => {
  const money = `| Project | Contract Value | Billed to Date | Actual Cost |
|---|---|:---|:---:|
| Waterfront Tower | $1,250,000.00 | $625,000.00 | $958,366.75 |
| Total | $1,970,000.00 | $769,000.00 | $1,229,711.75 |`;
  const compact: MarkdownViewProps["styles"] = {
    tableCell: { paddingHorizontal: 6 },
    tableHeaderText: { fontSize: 12 },
    tableCellText: { fontSize: 12 },
  };
  const cellsOf = (view: HTMLElement) => [
    ...view.querySelectorAll<HTMLElement>('[role="cell"]'),
  ];
  const textStyle = (cell: Element | undefined) =>
    getComputedStyle(cell!.firstElementChild!);

  it("puts figures on the right unless the author chose a side", async () => {
    const cells = cellsOf(await mount(money));
    expect(cells.slice(0, 4).map((cell) => textStyle(cell).textAlign)).toEqual([
      "left",
      "right",
      "left",
      "center",
    ]);
  });

  it("gives columns of figures the font for figures", () => {
    const theme = createTheme("executiveLight", {
      fonts: { numeric: "Figures" },
    });
    const { container } = render(
      <UIProvider defaultPreset={theme}>
        <MarkdownView value={money} />
      </UIProvider>,
    );
    const fonts = cellsOf(container)
      .slice(0, 4)
      .map((cell) => textStyle(cell).fontFamily.includes("Figures"));
    expect(fonts).toEqual([false, true, true, true]);
  });

  it("wraps to fit 367px when it is compact, and scrolls below that", async () => {
    const view = await mount(money, { styles: compact });
    const scroll = getTestId("markdown-table");
    reportWidth(scroll, 367);
    const first = () => getComputedStyle(cellsOf(view)[0]!);
    expect(first().position).not.toBe("sticky");
    expect(textStyle(cellsOf(view)[0]).fontSize).toBe("12px");
    reportWidth(scroll, 280);
    expect(first().position).toBe("sticky");
    expect(first().left).toBe("0px");
    expect(first().backgroundColor).toMatch(/^(#|rgb\(|rgba\(.*, ?1(\.0+)?\))/);
    expect(getComputedStyle(cellsOf(view)[1]!).position).not.toBe("sticky");
    const header = view.querySelector('[role="columnheader"]')!;
    expect(getComputedStyle(header).position).toBe("sticky");
    // The first column would cover nearly everything.
    reportWidth(scroll, 100);
    expect(first().position).not.toBe("sticky");
  });

  it("lets the app draw a cell, with room for it", async () => {
    const seen: MarkdownTableCell[] = [];
    const source = "|Task|State|\n|-|-|\n|Rail|**Blocked**|\n|Door|Open|";
    const minWidths = (view: HTMLElement) =>
      cellsOf(view).map((cell) => parseFloat(getComputedStyle(cell).minWidth));
    const before = minWidths(await mount(source));
    const view = await mount(source, {
      renderTableCell: (cell) => {
        seen.push(cell);
        if (cell.text === "Door") return "Gate";
        return cell.text === "Blocked" ? (
          <Badge tone="danger">{cell.text}</Badge>
        ) : undefined;
      },
    });
    expect(seen).toContainEqual({
      text: "Blocked",
      row: 0,
      column: 1,
      header: "State",
      align: "left",
    });
    expect(cellsOf(view).map((cell) => cell.textContent)).toEqual([
      "Rail",
      "Blocked",
      "Gate",
      "Open",
    ]);
    expect(minWidths(view)[1]).toBeGreaterThan(before[1]! + 20);
    expect(minWidths(view)[3]).toBe(minWidths(view)[1]);
    expect(queryTestId("markdown-table")).toBeTruthy();
  });
});
