// @vitest-environment happy-dom
import type { ReactNode } from "react";
import { Platform } from "react-native";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  columnFloors,
  CopyField,
  FilterPills,
  getColumnFloor,
  getTableLayout,
  RadioGroup,
  StatStrip,
  Tabs,
  UIProvider,
  type ClipboardAdapter,
} from "../index";
import { removeGlobals, restoreGlobals } from "../testing/globals";
import { getRole, getTestId, queryTestId, wait } from "../testing/queries";
import { focus, press, pressKey, render, reportWidth } from "../testing/render";

const app = (node: ReactNode) => <UIProvider reducedMotion>{node}</UIProvider>;
const originalClipboard = navigator.clipboard;
afterEach(() =>
  Object.defineProperty(navigator, "clipboard", {
    value: originalClipboard,
    configurable: true,
  }),
);

describe("RadioGroup", () => {
  const options = [
    { value: "standard", label: "Standard", description: "Five days" },
    { value: "locked", label: "Locked", disabled: true },
    { value: "urgent", label: "Urgent", description: "One day" },
    { value: "overnight", label: "Overnight" },
  ] as const;

  it("renders roles, descriptions, horizontal layout, and fires onChange + onValueChange", () => {
    const onValueChange = vi.fn();
    const onChange = vi.fn();
    render(
      app(
        <RadioGroup
          label="Priority"
          options={options}
          value="standard"
          orientation="horizontal"
          onValueChange={onValueChange}
          onChange={onChange}
        />,
      ),
    );
    const group = getRole("radiogroup", "Priority");
    expect(getComputedStyle(group).flexDirection).toBe("row");
    expect(group.textContent).toContain("Five days");
    press(getRole("radio", "Locked"));
    expect(onValueChange).not.toHaveBeenCalled();
    press(getRole("radio", "Urgent"));
    expect(onValueChange).toHaveBeenCalledWith("urgent");
    expect(onChange).toHaveBeenCalledWith("urgent");
  });

  it("supports roving tabIndex and arrow/Home/End/Space keys skipping disabled items", () => {
    const onValueChange = vi.fn();
    render(
      app(
        <RadioGroup
          aria-label="Priority"
          options={options}
          value={null}
          onValueChange={onValueChange}
        />,
      ),
    );
    const [std, locked, urg, ovn] = [
      "Standard",
      "Locked",
      "Urgent",
      "Overnight",
    ].map((n) => getRole("radio", n));
    expect(std!.tabIndex).toBe(0);
    expect(urg!.tabIndex).toBe(-1);
    expect(locked!.getAttribute("aria-disabled")).toBe("true");
    focus(std!);
    for (const [k, el, val] of [
      ["ArrowDown", std, "urgent"],
      ["ArrowRight", urg, "overnight"],
      ["ArrowUp", ovn, "urgent"],
      ["Home", urg, "standard"],
      ["End", std, "overnight"],
      ["ArrowLeft", ovn, "urgent"],
      [" ", urg, "urgent"],
    ] as const) {
      pressKey(k, el!);
      expect(onValueChange).toHaveBeenLastCalledWith(val);
    }
    expect(document.activeElement).toBe(urg);
  });
});

describe("CopyField", () => {
  it.each(["ios", "android", "web"] as const)(
    "copies through the clipboard given to UIProvider on %s",
    async (os) => {
      Platform.OS = os;
      removeGlobals("navigator");
      const writeText = vi
        .fn<ClipboardAdapter["writeText"]>()
        .mockResolvedValueOnce(true)
        .mockResolvedValueOnce(false);
      const view = render(
        <UIProvider clipboard={{ writeText }}>
          <CopyField value="tok" testID="a" />
          <CopyField value="tok" testID="b" />
        </UIProvider>,
      );
      press(getTestId("a-copy"));
      press(getTestId("b-copy"));
      await wait();
      expect(writeText.mock.calls).toEqual([["tok"], ["tok"]]);
      expect(getTestId("a-copy").textContent).toBe("Copied");
      expect(getTestId("b").textContent).toContain("copy it yourself");
      view.rerender(null);
      restoreGlobals();
    },
  );

  it("copies value, shows Copied temporarily, and resets", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText },
      configurable: true,
    });
    render(
      app(
        <CopyField
          label="Endpoint"
          value="https://api.example.com"
          monospace
          copiedDurationMs={30}
          testID="ep"
        />,
      ),
    );
    press(getTestId("ep-copy"));
    await wait(5);
    expect(writeText).toHaveBeenCalledExactlyOnceWith(
      "https://api.example.com",
    );
    expect(getTestId("ep-copy").textContent).toBe("Copied");
    await wait(45);
    expect(getTestId("ep-copy").textContent).toBe("Copy");
  });

  it("masks/reveals while copying the real value and falls back on error", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText },
      configurable: true,
    });
    const { rerender } = render(
      app(
        <CopyField
          label="API key"
          value="sk_live_987"
          masked
          revealable
          testID="k"
        />,
      ),
    );
    expect(getTestId("k-value").textContent).toBe("••••••••••••");
    press(getTestId("k-copy"));
    await wait(5);
    expect(writeText).toHaveBeenCalledWith("sk_live_987");
    press(getTestId("k-reveal"));
    expect(getTestId("k-value").textContent).toBe("sk_live_987");
    press(getTestId("k-reveal"));
    expect(getTestId("k-value").textContent).toBe("••••••••••••");
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText: vi.fn().mockRejectedValue(new Error("Denied")) },
      configurable: true,
    });
    rerender(app(<CopyField value="ABC-123" testID="c" />));
    press(getTestId("c-copy"));
    await wait(5);
    expect(
      getRole(
        "status",
        "Copying does not work here. Select the value and copy it yourself.",
      ),
    ).toBeTruthy();
  });

  it("calls onCopy on success and honors fallback return values on failure", async () => {
    const onCopy = vi.fn<() => boolean>();
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText: vi.fn().mockResolvedValue(undefined) },
      configurable: true,
    });
    const { rerender } = render(
      app(<CopyField value="tok_ok" onCopy={onCopy} testID="ok" />),
    );
    press(getTestId("ok-copy"));
    await wait(5);
    expect(onCopy).toHaveBeenCalledExactlyOnceWith("tok_ok", { copied: true });
    expect(getTestId("ok-copy").textContent).toBe("Copied");

    onCopy.mockReset().mockReturnValueOnce(true);
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText: vi.fn().mockRejectedValue(new Error("Denied")) },
      configurable: true,
    });
    rerender(app(<CopyField value="tok_fb" onCopy={onCopy} testID="fb" />));
    press(getTestId("fb-copy"));
    await wait(5);
    expect(onCopy).toHaveBeenCalledExactlyOnceWith("tok_fb", { copied: false });
    expect(getTestId("fb-copy").textContent).toBe("Copied");

    onCopy.mockReset().mockReturnValueOnce(false);
    rerender(app(<CopyField value="tok_no" onCopy={onCopy} testID="no" />));
    press(getTestId("no-copy"));
    await wait(5);
    expect(onCopy).toHaveBeenCalledExactlyOnceWith("tok_no", { copied: false });
    expect(
      getRole(
        "status",
        "Copying does not work here. Select the value and copy it yourself.",
      ),
    ).toBeTruthy();
  });
});

describe("StatStrip", () => {
  it("renders items, hides when empty, and adapts columns to width", () => {
    const { rerender } = render(app(<StatStrip items={[]} testID="empty" />));
    expect(queryTestId("empty")).toBeNull();
    rerender(
      app(
        <StatStrip
          aria-label="Summary"
          testID="stats"
          items={[
            { label: "Open", value: 12 },
            { label: "Late", value: 3, tone: "warning", hint: "2 urgent" },
            { label: "Quoted", value: "$42,800", tone: "accent" },
            { label: "Done", value: 8, tone: "success" },
          ]}
        />,
      ),
    );
    const root = getTestId("stats");
    expect(root.textContent).toContain("2 urgent");
    reportWidth(root, 480);
    expect((root.children[0] as HTMLElement).style.width).toBe("50%");
    reportWidth(root, 960);
    expect((root.children[0] as HTMLElement).style.width).toBe("25%");
  });
});

describe("FilterPills clearable", () => {
  const options = [
    { value: "open", label: "Open" },
    { value: "done", label: "Done" },
  ] as const;
  it("keeps active selection by default and clears when clearable is true", () => {
    const onValueChange = vi.fn();
    const { rerender } = render(
      app(
        <FilterPills
          aria-label="Status"
          options={options}
          value="open"
          onValueChange={onValueChange}
        />,
      ),
    );
    press(getRole("button", "Open"));
    expect(onValueChange).toHaveBeenLastCalledWith("open");
    rerender(
      app(
        <FilterPills
          aria-label="Status"
          options={options}
          clearable
          value="open"
          onValueChange={onValueChange}
        />,
      ),
    );
    press(getRole("button", "Open"));
    expect(onValueChange).toHaveBeenLastCalledWith(null);
    rerender(
      app(
        <FilterPills
          aria-label="Status"
          options={options}
          clearable
          value={undefined}
          onValueChange={onValueChange}
        />,
      ),
    );
    expect(getRole("button", "All").getAttribute("aria-pressed")).toBe("true");
  });
});

describe("tableLayout public export", () => {
  it("exports columnFloors, getColumnFloor, and getTableLayout from the package root", () => {
    const columns = [
      {
        key: "title",
        header: "Job",
        value: (row: { title: string }) => row.title,
      },
      { key: "cost", header: "Cost", kind: "money" as const, value: () => 400 },
    ];
    expect(columnFloors.title).toBe(200);
    expect(getColumnFloor(columns[1]!, {})).toBe(columnFloors.money);
    const layout = getTableLayout({
      columns,
      rows: [{ title: "Pump" }],
      gap: 12,
      padding: 24,
    });
    expect(layout.minWidth).toBeGreaterThan(columnFloors.title);
    expect(layout.columns.get("cost")?.floor).toBe(columnFloors.money);
  });
});

describe("StatStrip links", () => {
  it("makes only figures with onPress or href interactive", () => {
    const onPress = vi.fn();
    render(
      app(
        <StatStrip
          items={[
            { label: "Open", value: 12, testID: "plain" },
            { label: "Late", value: 3, hint: "2 urgent", onPress },
            { label: "Done", value: 8, href: "/jobs?status=done" },
          ]}
        />,
      ),
    );
    expect(getTestId("plain").getAttribute("role")).toBe("listitem");
    expect(document.querySelectorAll('[role="listitem"]')).toHaveLength(3);
    press(getRole("button", "Late, 3, 2 urgent"));
    expect(onPress).toHaveBeenCalledOnce();
    expect(getRole("link", "Done, 8").getAttribute("href")).toBe(
      "/jobs?status=done",
    );
  });
});

describe("zero and empty values", () => {
  it("names an interactive figure of 0", () => {
    render(
      app(
        <StatStrip
          items={[{ label: "Overdue", value: 0, onPress: vi.fn() }]}
        />,
      ),
    );
    expect(getRole("button", "Overdue, 0")).toBeTruthy();
  });

  it("shows a tab badge of 0, and falls back to count without one", () => {
    render(
      app(
        <Tabs
          aria-label="Sections"
          value="a"
          onValueChange={vi.fn()}
          items={[
            { value: "a", label: "Notes", badge: 0, count: 4 },
            { value: "b", label: "Files", badge: "", count: 3 },
            { value: "c", label: "Steps", badge: "" },
          ]}
        />,
      ),
    );
    expect(getRole("tab", "Notes, 0").textContent).toBe("Notes0");
    expect(getRole("tab", "Files").textContent).toBe("Files3");
    expect(getRole("tab", "Steps").children).toHaveLength(1);
  });
});

describe("CopyField on a phone", () => {
  it("has a Copy button only when the app can copy", () => {
    Platform.OS = "ios";
    const { rerender } = render(app(<CopyField value="A-1" testID="c" />));
    expect(getTestId("c-value").textContent).toBe("A-1");
    expect(queryTestId("c-copy")).toBeNull();
    rerender(app(<CopyField value="A-1" testID="c" onCopy={() => true} />));
    expect(getTestId("c-copy")).toBeTruthy();
  });
});
