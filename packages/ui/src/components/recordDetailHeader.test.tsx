// @vitest-environment happy-dom
import Copy from "lucide-react-native/icons/copy";
import Pencil from "lucide-react-native/icons/pencil";
import Printer from "lucide-react-native/icons/printer";
import Trash2 from "lucide-react-native/icons/trash-2";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  Button,
  Drawer,
  IconButton,
  RecordDetailView,
  ScreenHeader,
  Text,
  UIProvider,
  type RecordDetailViewProps,
} from "../index";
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

  it("skips destructive secondary actions without priority and demotes iconless actions to More", async () => {
    setWindowWidth(375);
    const onApprove = vi.fn();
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
            { label: "Approve", onPress: onApprove },
          ]}
          overflowActions={[{ label: "Export", onPress: noop }]}
        />,
      ),
    );

    expect(rowButtons()).toEqual(["More actions"]);
    press(getTestId("detail-more"));
    await wait();
    const items = [
      ...getRole("menu", "More actions").querySelectorAll('[role="menuitem"]'),
    ].map((el) => el.getAttribute("aria-label"));
    expect(items).toEqual(["Approve", "Export", "Delete permit"]);
    press(getRole("menuitem", "Approve"));
    expect(onApprove).toHaveBeenCalledTimes(1);
  });

  it("demotes iconless primaryAction ahead of secondaryActions and promotes highest-priority icon action on narrow widths", async () => {
    setWindowWidth(390);
    const onComplete = vi.fn();
    const onPrint = vi.fn();
    render(
      app(
        <RecordDetailView
          title={longTitle}
          onBack={noop}
          onClose={noop}
          aiAction={{ id: "ask", label: "Ask AI", onPress: noop }}
          primaryAction={{ label: "Mark as complete", onPress: onComplete }}
          secondaryActions={[
            {
              label: "Print / PDF Safety Packet",
              onPress: onPrint,
              priority: 5,
            },
            { label: "Edit", icon: Pencil, priority: 10, onPress: noop },
          ]}
          overflowActions={[{ label: "Archive", onPress: noop }]}
        />,
      ),
    );

    expect(rowButtons()).toEqual([
      "Back",
      "Ask AI",
      "Edit",
      "More actions",
      "Close",
    ]);
    press(getTestId("detail-more"));
    await wait();
    const items = [
      ...getRole("menu", "More actions").querySelectorAll('[role="menuitem"]'),
    ].map((el) => el.getAttribute("aria-label"));
    expect(items).toEqual([
      "Mark as complete",
      "Print / PDF Safety Packet",
      "Archive",
    ]);
    press(getRole("menuitem", "Mark as complete"));
    expect(onComplete).toHaveBeenCalledTimes(1);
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

  it("renders optional leading slot on phone root detail views without onBack/onClose and alongside them", () => {
    const onMenu = vi.fn();
    const onBack = vi.fn();
    const onClose = vi.fn();
    setWindowWidth(390);
    const { rerender } = render(
      app(
        <RecordDetailView
          title="Downtown Clinic"
          leading={
            <IconButton
              icon={Copy}
              size="sm"
              aria-label="Open menu"
              onPress={onMenu}
              testID="detail-menu"
            />
          }
        />,
      ),
    );
    expect(rowButtons()).toEqual(["Open menu"]);
    press(getTestId("detail-menu"));
    expect(onMenu).toHaveBeenCalledOnce();

    // Preserves onBack and onClose order when combined with leading
    rerender(
      app(
        <RecordDetailView
          title="Downtown Clinic"
          leading={
            <IconButton
              icon={Copy}
              size="sm"
              aria-label="Open menu"
              onPress={onMenu}
              testID="detail-menu"
            />
          }
          onBack={onBack}
          onClose={onClose}
        />,
      ),
    );
    expect(rowButtons()).toEqual(["Open menu", "Back", "Close"]);
    expect(getComputedStyle(getTestId("detail-back")).marginLeft).not.toBe(
      "-8px",
    );
    press(getTestId("detail-back"));
    press(getTestId("detail-close"));
    expect(onBack).toHaveBeenCalledOnce();
    expect(onClose).toHaveBeenCalledOnce();

    // Omitting leading keeps existing onBack/onClose untouched
    rerender(
      app(
        <RecordDetailView
          title="Downtown Clinic"
          onBack={onBack}
          onClose={onClose}
        />,
      ),
    );
    expect(queryTestId("detail-menu")).toBeNull();
    expect(getComputedStyle(getTestId("detail-back")).marginLeft).toBe("-8px");
    expect(rowButtons()).toEqual(["Back", "Close"]);
  });

  it("applies minWidth: 0 on HeaderTitle only when lines is defined and keeps headerExtra as a wrapping row", () => {
    setWindowWidth(1440);
    const { rerender } = render(
      app(
        <RecordDetailView
          title={longTitle}
          headerExtra={
            <>
              <IconButton
                icon={Printer}
                size="sm"
                variant="ghost"
                aria-label="Print"
              />
              <Button size="sm" variant="secondary">
                Ask AI
              </Button>
            </>
          }
        />,
      ),
    );

    expect(getComputedStyle(getTestId("detail-title")).minWidth).not.toBe(
      "0px",
    );
    const extraStyle = getComputedStyle(getTestId("detail-header-extra"));
    expect(extraStyle.flexDirection).toBe("row");
    expect(extraStyle.flexWrap).toBe("wrap");
    expect(extraStyle.alignItems).toBe("center");
    expect(extraStyle.columnGap || extraStyle.gap).toBe("8px");

    setWindowWidth(375);
    rerender(app(<RecordDetailView title={longTitle} />));
    const narrowTitleStyle = getComputedStyle(getTestId("detail-title"));
    expect(narrowTitleStyle.minWidth).toBe("0px");
    expect(narrowTitleStyle.whiteSpace).toBe("nowrap");
    expect(narrowTitleStyle.textOverflow).toBe("ellipsis");

    rerender(app(<ScreenHeader title={longTitle} />));
    const screenHeaderTitleStyle = getComputedStyle(getTestId("header-title"));
    expect(screenHeaderTitleStyle.minWidth).toBe("0px");
    expect(screenHeaderTitleStyle.whiteSpace).toBe("nowrap");
  });

  it("preserves v0.1.4 callers without aiAction or priority", async () => {
    const assign = vi.fn();
    const originalLocation = window.location;
    Object.defineProperty(window, "location", {
      value: { ...originalLocation, assign },
      configurable: true,
    });
    try {
      setWindowWidth(390);
      const { rerender } = render(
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

      expect(rowButtons()).toEqual(["More actions"]);
      press(getTestId("detail-more"));
      await wait();
      const items = [
        ...getRole("menu", "More actions").querySelectorAll(
          '[role="menuitem"]',
        ),
      ].map((el) => el.getAttribute("aria-label"));
      expect(items).toEqual(["Open page", "Delete"]);
      press(getRole("menuitem", "Open page"));
      expect(assign).toHaveBeenCalledExactlyOnceWith("/jobs/7");

      setWindowWidth(1280);
      rerender(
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
      expect(getRole("link", "Open page").getAttribute("href")).toBe("/jobs/7");
    } finally {
      Object.defineProperty(window, "location", {
        value: originalLocation,
        configurable: true,
      });
    }
  });
});

describe("linked subtitle and breadcrumbs", () => {
  it("links a ScreenHeader subtitle, and leaves plain ones as text", () => {
    const onSubtitlePress = vi.fn();
    const header = (props: object) =>
      app(<ScreenHeader title="Return" subtitle="Mill Row Ltd" {...props} />);
    const { rerender } = render(header({}));
    expect(queryTestId("header-subtitle-link")).toBeNull();
    rerender(header({ subtitleHref: "/clients/7" }));
    expect(getRole("link", "Mill Row Ltd").getAttribute("href")).toBe(
      "/clients/7",
    );
    rerender(header({ onSubtitlePress }));
    press(getRole("button", "Mill Row Ltd"));
    expect(onSubtitlePress).toHaveBeenCalledOnce();
  });

  it("shows both on a RecordDetailView", () => {
    const onSubtitlePress = vi.fn();
    render(
      app(
        <RecordDetailView
          title="Return"
          subtitle="Mill Row Ltd"
          subtitleHref="/clients/7"
          onSubtitlePress={onSubtitlePress}
          breadcrumbs={[{ label: "Work", href: "/work" }]}
        />,
      ),
    );
    press(getRole("link", "Mill Row Ltd"));
    expect(onSubtitlePress).toHaveBeenCalledOnce();
    expect(getRole("link", "Work").getAttribute("href")).toBe("/work");
  });
});

describe("RecordDetailView tabs and errors", () => {
  const view = (props: Partial<RecordDetailViewProps> = {}) =>
    app(
      <RecordDetailView
        title="Return"
        tabs={[
          { value: "a", label: "Steps", badge: "2 of 5", content: "A body" },
          { value: "b", label: "Files", count: 3, content: "B body" },
        ]}
        {...props}
      />,
    );
  const panels = () => document.querySelectorAll('[role="tabpanel"]').length;

  it("shows words or a number beside a tab", () => {
    render(view());
    expect(getRole("tab", "Steps, 2 of 5").textContent).toBe("Steps2 of 5");
    expect(getRole("tab", "Files").textContent).toBe("Files3");
  });

  it("keeps visited tabs mounted unless told not to", () => {
    const { rerender } = render(view());
    press(getRole("tab", "Files"));
    expect(panels()).toBe(2);
    rerender(view({ unmountInactiveTabs: true }));
    expect(panels()).toBe(1);
    expect(document.body.textContent).toContain("B body");
  });

  it("offers another try only with onRetry", () => {
    const onRetry = vi.fn();
    const { rerender } = render(view({ error: "It did not load" }));
    expect(queryTestId("detail-retry")).toBeNull();
    rerender(view({ error: "It did not load", onRetry }));
    press(getTestId("detail-retry"));
    expect(onRetry).toHaveBeenCalledOnce();
  });
});
