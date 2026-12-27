// @vitest-environment happy-dom
import Copy from "lucide-react-native/icons/copy";
import Pencil from "lucide-react-native/icons/pencil";
import Printer from "lucide-react-native/icons/printer";
import Trash2 from "lucide-react-native/icons/trash-2";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { Drawer, RecordDetailView, Text, UIProvider } from "../index";
import {
  getRole,
  getTestId,
  queryRole,
  queryTestId,
  wait,
} from "../testing/queries";
import { press, render, reportWidth, setWindowWidth } from "../testing/render";

const noop = () => undefined;
const app = (node: ReactNode) => <UIProvider reducedMotion>{node}</UIProvider>;
const longTitle =
  "Esplanade Construction — Phase 2 Structural Steel & Safety Packet Review";

const rowButtons = () =>
  [...getTestId("detail-header-row").querySelectorAll("button, a")].map((el) =>
    el.getAttribute("aria-label"),
  );

beforeEach(() => setWindowWidth(1280));

describe("RecordDetailView compact mobile header", () => {
  it.each([375, 390])(
    "keeps dense actions on a single centered row at %ipx",
    (width) => {
      setWindowWidth(width);
      render(
        app(
          <RecordDetailView
            title={longTitle}
            subtitle="WO-104 at Harbor Point"
            onBack={noop}
            aiAction={{ id: "ask", label: "Ask AI", onPress: noop }}
            secondaryActions={[
              {
                label: "Print / PDF Safety Packet",
                icon: Printer,
                priority: 1,
                href: "/print/104",
              },
              {
                label: "Edit",
                icon: Pencil,
                priority: 10,
                onPress: noop,
              },
            ]}
            overflowActions={[
              { label: "Delete", variant: "danger", onPress: noop },
            ]}
          />,
        ),
      );

      const headerRow = getTestId("detail-header-row");
      expect(getComputedStyle(headerRow).alignItems).toBe("center");
      expect(getComputedStyle(getTestId("detail-actions")).flexWrap).toBe(
        "nowrap",
      );
      expect(rowButtons()).toEqual(["Back", "Ask AI", "Edit", "More actions"]);
      expect(queryRole("button", "Print / PDF Safety Packet")).toBeUndefined();
      expect(queryRole("link", "Print / PDF Safety Packet")).toBeUndefined();
      expect(queryTestId("detail-header-extra")).toBeNull();

      const titleStyle = getComputedStyle(getTestId("detail-title"));
      expect(titleStyle.whiteSpace).toBe("nowrap");
      expect(titleStyle.textOverflow).toBe("ellipsis");
      expect(getTestId("detail-title").getAttribute("aria-label")).toBe(
        longTitle,
      );
    },
  );

  it("adapts to a narrow container width even on a desktop window", () => {
    render(
      app(
        <RecordDetailView
          title={longTitle}
          aiAction={{ id: "ask", label: "Ask AI", onPress: noop }}
          secondaryActions={[
            { label: "Edit", icon: Pencil, priority: 5, onPress: noop },
            { label: "Print", icon: Printer, priority: 1, onPress: noop },
          ]}
        />,
      ),
    );
    expect(rowButtons()).toEqual(["Ask AI", "Edit", "Print"]);
    reportWidth(getTestId("record-detail"), 390);
    expect(rowButtons()).toEqual(["Ask AI", "Edit", "More actions"]);
  });

  it("gives primaryAction precedence over higher-priority secondaryActions", async () => {
    setWindowWidth(390);
    render(
      app(
        <RecordDetailView
          title="Work order"
          primaryAction={{ label: "Mark done", icon: Copy, onPress: noop }}
          secondaryActions={[
            { label: "Edit", icon: Pencil, priority: 10, onPress: noop },
            { label: "Print", icon: Printer, priority: 1, onPress: noop },
          ]}
          overflowActions={[{ label: "Archive", onPress: noop }]}
        />,
      ),
    );

    expect(rowButtons()).toEqual(["Mark done", "More actions"]);
    press(getTestId("detail-more"));
    await wait();
    const items = [
      ...getRole("menu", "More actions").querySelectorAll('[role="menuitem"]'),
    ].map((el) => el.getAttribute("aria-label"));
    expect(items).toEqual(["Edit", "Print", "Archive"]);
  });

  it("skips destructive secondary actions without priority and renders text buttons without icons", async () => {
    setWindowWidth(375);
    render(
      app(
        <RecordDetailView
          title="Permit"
          secondaryActions={[
            {
              label: "Delete permit",
              destructive: true,
              icon: Trash2,
              onPress: noop,
            },
            { label: "Approve", onPress: noop },
          ]}
        />,
      ),
    );

    expect(rowButtons()).toEqual(["Approve", "More actions"]);
    expect(getRole("button", "Approve").textContent).toBe("Approve");
    press(getTestId("detail-more"));
    await wait();
    const items = [
      ...getRole("menu", "More actions").querySelectorAll('[role="menuitem"]'),
    ].map((el) => el.getAttribute("aria-label"));
    expect(items).toEqual(["Delete permit"]);
  });

  it("prepends demoted actions to More and preserves href, onPress, disabled, destructive, and icon", async () => {
    setWindowWidth(375);
    const onDuplicate = vi.fn();
    const onDisabled = vi.fn();
    const assign = vi.fn();
    const originalLocation = window.location;
    Object.defineProperty(window, "location", {
      value: { ...originalLocation, assign },
      configurable: true,
    });
    try {
      render(
        app(
          <RecordDetailView
            title="Subcontractor"
            aiAction={{ id: "ask", label: "Ask AI", onPress: noop }}
            secondaryActions={[
              { label: "Edit", icon: Pencil, priority: 10, onPress: noop },
              {
                label: "Print / PDF Safety Packet",
                icon: Printer,
                priority: 5,
                href: "/safety-packet.pdf",
              },
              {
                label: "Locked action",
                icon: Copy,
                priority: 2,
                disabled: true,
                onPress: onDisabled,
              },
            ]}
            overflowActions={[
              { label: "Duplicate", icon: Copy, onPress: onDuplicate },
              {
                label: "Delete",
                icon: Trash2,
                variant: "danger",
                onPress: noop,
              },
            ]}
          />,
        ),
      );

      press(getTestId("detail-more"));
      await wait();
      const menu = getRole("menu", "More actions");
      const items = [
        ...menu.querySelectorAll<HTMLElement>('[role="menuitem"]'),
      ];
      expect(items.map((el) => el.getAttribute("aria-label"))).toEqual([
        "Print / PDF Safety Packet",
        "Locked action",
        "Duplicate",
        "Delete",
      ]);
      expect(items[0]?.querySelector("svg")).not.toBeNull();
      expect(menu.querySelector('[role="separator"]')).not.toBeNull();

      press(items[1]);
      expect(onDisabled).not.toHaveBeenCalled();

      press(items[0]);
      await wait(10);
      expect(assign).toHaveBeenCalledExactlyOnceWith("/safety-packet.pdf");

      press(getTestId("detail-more"));
      await wait();
      press(getRole("menuitem", "Duplicate"));
      expect(onDuplicate).toHaveBeenCalledTimes(1);
    } finally {
      Object.defineProperty(window, "location", {
        value: originalLocation,
        configurable: true,
      });
    }
  });

  it("keeps drawer Close on the single row on phones and expand before Close on desktop", () => {
    const onClose = vi.fn();
    setWindowWidth(375);
    const { rerender } = render(
      app(
        <Drawer
          visible
          onClose={onClose}
          title="Job"
          hideHeader
          scrollable={false}
        >
          <RecordDetailView
            title={longTitle}
            onClose={onClose}
            aiAction={{ id: "ask", label: "Ask AI", onPress: noop }}
            secondaryActions={[
              { label: "Edit", icon: Pencil, priority: 10, onPress: noop },
              { label: "Print", icon: Printer, priority: 1, onPress: noop },
            ]}
          />
        </Drawer>,
      ),
    );

    expect(rowButtons()).toEqual(["Ask AI", "Edit", "More actions", "Close"]);
    expect(queryTestId("drawer-expand")).toBeNull();
    press(getTestId("detail-close"));
    expect(onClose).toHaveBeenCalledTimes(1);

    setWindowWidth(1440);
    rerender(
      app(
        <Drawer
          visible
          onClose={onClose}
          title="Job"
          hideHeader
          scrollable={false}
        >
          <RecordDetailView
            title={longTitle}
            onClose={onClose}
            aiAction={{ id: "ask", label: "Ask AI", onPress: noop }}
            secondaryActions={[
              { label: "Edit", icon: Pencil, priority: 10, onPress: noop },
              { label: "Print", icon: Printer, priority: 1, onPress: noop },
            ]}
          />
        </Drawer>,
      ),
    );

    expect(rowButtons()).toEqual([
      "Ask AI",
      "Edit",
      "Print",
      "Expand to full screen",
      "Close",
    ]);
    expect(getTestId("drawer-expand").nextElementSibling).toBe(
      getTestId("detail-close"),
    );
  });

  it("renders full labels and optional headerExtra below the row at 1440px", () => {
    setWindowWidth(1440);
    const { rerender } = render(
      app(
        <RecordDetailView
          title={longTitle}
          status={{ label: "Open", tone: "accent" }}
          onBack={noop}
          aiAction={{ id: "ask", label: "Ask AI", onPress: noop }}
          secondaryActions={[
            { label: "Edit", icon: Pencil, priority: 10, onPress: noop },
            { label: "Print", icon: Printer, priority: 1, onPress: noop },
          ]}
          primaryAction={{ label: "Approve", onPress: noop }}
          overflowActions={[{ label: "Archive", onPress: noop }]}
        />,
      ),
    );

    expect(getComputedStyle(getTestId("detail-header-row")).alignItems).toBe(
      "center",
    );
    expect(getComputedStyle(getTestId("detail-title")).whiteSpace).not.toBe(
      "nowrap",
    );
    expect(rowButtons()).toEqual([
      "Back",
      "Ask AI",
      "Edit",
      "Print",
      "Approve",
      "More actions",
    ]);
    expect(queryTestId("detail-header-extra")).toBeNull();

    rerender(
      app(
        <RecordDetailView
          title={longTitle}
          headerExtra={<Text>Synced 2m ago</Text>}
        />,
      ),
    );
    const extra = getTestId("detail-header-extra");
    expect(extra.textContent).toBe("Synced 2m ago");
    expect(getTestId("detail-header-row").contains(extra)).toBe(false);
  });

  it("preserves v0.1.4 callers without aiAction or priority", async () => {
    setWindowWidth(390);
    render(
      app(
        <RecordDetailView
          title="Pump swap"
          subtitle="Site 4"
          status={{ label: "Open", tone: "accent" }}
          primaryAction={{ label: "Open page", href: "/jobs/7" }}
          overflowActions={[
            { label: "Delete", variant: "danger", onPress: noop },
          ]}
        />,
      ),
    );

    expect(rowButtons()).toEqual(["Open page", "More actions"]);
    expect(getRole("link", "Open page").getAttribute("href")).toBe("/jobs/7");
    press(getTestId("detail-more"));
    await wait();
    const dangerItem = getRole("menuitem", "Delete");
    expect(dangerItem).toBeTruthy();
  });
});
