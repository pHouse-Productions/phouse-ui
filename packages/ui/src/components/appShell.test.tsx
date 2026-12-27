// @vitest-environment happy-dom
import { StrictMode, useState } from "react";
import { describe, expect, it, vi } from "vitest";
import {
  AppShell,
  AppShellMenuButton,
  Input,
  ScreenHeader,
  UIProvider,
  useAppShell,
  type AppShellProps,
  type AppShellState,
  type SideMenuSection,
} from "../index";
import { getRole, getTestId, queryTestId } from "../testing/queries";
import { press, render, setWindowWidth, type } from "../testing/render";

const sections: SideMenuSection[] = [
  { items: [{ id: "today", label: "Today" }] },
  {
    title: "Office",
    collapsible: true,
    items: [{ id: "invoices", label: "Invoices" }],
  },
  {
    id: "setup",
    title: "Settings",
    collapsible: true,
    defaultOpen: false,
    items: [{ id: "users", label: "Users" }],
  },
];
let shell: AppShellState;
const Screen = () => {
  shell = useAppShell();
  return (
    <ScreenHeader title="Jobs" leading={<AppShellMenuButton />} level={2} />
  );
};
const app = (props: Partial<AppShellProps> = {}) => (
  <StrictMode>
    <UIProvider reducedMotion>
      <AppShell sections={sections} {...props}>
        <Screen />
      </AppShell>
    </UIProvider>
  </StrictMode>
);
const isOpen = (title: string) =>
  getTestId(`side-menu-section-${title}`).getAttribute("aria-expanded") ===
  "true";
const banner = () => document.querySelector("header, [role=banner]");

describe("AppShell", () => {
  it("leaves its menu button to the screen", () => {
    setWindowWidth(390);
    render(app({ hideTopBar: true, title: "Jobs" }));
    expect(banner()).toBeNull();
    expect(
      document.querySelectorAll('[data-testid="app-shell-menu"]'),
    ).toHaveLength(1);
    expect(shell).toMatchObject({ mode: "drawer", drawerOpen: false });
    press(getTestId("app-shell-menu"));
    expect(queryTestId("app-shell-drawer")).not.toBeNull();
    expect(shell.drawerOpen).toBe(true);
    expect(getTestId("app-shell-menu").getAttribute("aria-expanded")).toBe(
      "true",
    );
  });

  it("draws no menu button beside a sidebar or its rail", () => {
    const view = render(app({ collapsible: true }));
    expect(queryTestId("app-shell-menu")).toBeNull();
    expect(shell).toMatchObject({ mode: "sidebar", collapsed: false });
    press(getTestId("app-shell-collapse"));
    expect(shell.collapsed).toBe(true);
    expect(queryTestId("app-shell-menu")).toBeNull();
    view.rerender(app());
    expect(shell.collapsed).toBe(false);
  });

  it("keeps the top bar by default", () => {
    setWindowWidth(390);
    render(app());
    expect(banner()).not.toBeNull();
  });

  it("changes to a sidebar where the app says", () => {
    setWindowWidth(800);
    const view = render(app());
    expect(shell.mode).toBe("drawer");
    view.rerender(app({ sidebarBreakpoint: 768 }));
    expect(shell.mode).toBe("sidebar");
    view.rerender(app({ sidebarBreakpoint: 768, mode: "drawer" }));
    expect(shell.mode).toBe("drawer");
  });

  it("ignores the drawer beside a sidebar", () => {
    const onOpenChange = vi.fn();
    const onCollapsedChange = vi.fn();
    render(app({ onOpenChange, onCollapsedChange }));
    shell.openDrawer();
    shell.toggleDrawer();
    shell.toggleCollapsed();
    expect(onOpenChange).not.toHaveBeenCalled();
    expect(onCollapsedChange).not.toHaveBeenCalled();
  });

  it("marks its chrome for print styles", () => {
    setWindowWidth(390);
    const marked = () => document.querySelectorAll('[data-print="hide"]');
    const chromeDataSet = { print: "hide" };
    const view = render(app({ chromeDataSet, defaultOpen: true }));
    // The bar, the drawer and what darkens the page behind it.
    expect(marked()).toHaveLength(3);
    expect(
      getTestId("app-shell-drawer").closest("[data-print]"),
    ).not.toBeNull();
    setWindowWidth(1280);
    view.rerender(app({ chromeDataSet, title: "Jobs" }));
    expect(getTestId("app-shell-sidebar").dataset.print).toBe("hide");
    expect(banner()?.getAttribute("data-print")).toBe("hide");
    expect(getTestId("screen-header").closest("[data-print]")).toBeNull();
  });
});

it("works without a shell around it", () => {
  render(
    <UIProvider>
      <Screen />
    </UIProvider>,
  );
  expect(shell.mode).toBe("sidebar");
  expect(() => shell.openDrawer()).not.toThrow();
  expect(queryTestId("app-shell-menu")).toBeNull();
});

describe("SideMenu", () => {
  it("keeps the text of its top slot while the rail hides it", () => {
    const Search = () => {
      const [text, setText] = useState("");
      return (
        <Input
          aria-label="Find a page"
          value={text}
          onChangeText={setText}
          testID="find"
        />
      );
    };
    render(app({ collapsible: true, topSlot: <Search /> }));
    type(getTestId("find"), "inv");
    press(getTestId("app-shell-collapse"));
    expect(getTestId("find").closest("[inert]")).not.toBeNull();
    press(getTestId("app-shell-collapse"));
    expect(getTestId("find").closest("[inert]")).toBeNull();
    expect(getTestId("find")).toHaveProperty("value", "inv");
  });

  it("owns its sections until someone else does", () => {
    const onOpenSectionsChange = vi.fn();
    render(app({ onOpenSectionsChange }));
    expect([isOpen("Office"), isOpen("Settings")]).toEqual([true, false]);
    press(getTestId("side-menu-section-Office"));
    expect(isOpen("Office")).toBe(false);
    expect(onOpenSectionsChange).toHaveBeenCalledExactlyOnceWith({
      Office: false,
      setup: false,
    });
  });

  it("opens the section of the active item, and leaves it open", () => {
    const view = render(app({ activeId: "today" }));
    view.rerender(app({ activeId: "users" }));
    expect(isOpen("Settings")).toBe(true);
    view.rerender(app({ activeId: "today" }));
    expect(isOpen("Settings")).toBe(true);
  });

  it("only asks when its sections are controlled", () => {
    const onOpenSectionsChange = vi.fn();
    const props = { openSections: { Office: false }, onOpenSectionsChange };
    const view = render(app({ ...props, activeId: "today" }));
    // The one that is left out follows its own default.
    expect([isOpen("Office"), isOpen("Settings")]).toEqual([false, false]);
    press(getTestId("side-menu-section-Office"));
    expect(isOpen("Office")).toBe(false);
    expect(onOpenSectionsChange).toHaveBeenLastCalledWith({
      Office: true,
      setup: false,
    });
    onOpenSectionsChange.mockClear();
    view.rerender(app({ ...props, activeId: "invoices" }));
    expect(isOpen("Office")).toBe(false);
    expect(onOpenSectionsChange).toHaveBeenCalledExactlyOnceWith({
      Office: true,
      setup: false,
    });
  });
});

describe("ScreenHeader breadcrumbs", () => {
  it("links the way here, and names the last place", () => {
    const openSites = vi.fn();
    render(
      <UIProvider>
        <ScreenHeader
          title="Crane"
          breadcrumbs={[
            { label: "Home", onPress: openSites },
            { label: "Sites", href: "/sites", onPress: openSites },
            { label: "Mill Row" },
          ]}
        />
      </UIProvider>,
    );
    press(getRole("button", "Home"));
    const link = getRole("link", "Sites");
    expect(link.tagName).toBe("A");
    expect(link.getAttribute("href")).toBe("/sites");
    press(link);
    expect(openSites).toHaveBeenCalledTimes(2);
    expect(document.querySelector('[aria-current="page"]')?.textContent).toBe(
      "Mill Row",
    );
  });
  it("draws nothing for none", () => {
    render(
      <UIProvider>
        <ScreenHeader title="Crane" breadcrumbs={[]} />
      </UIProvider>,
    );
    expect(queryTestId("header-breadcrumbs")).toBeNull();
  });
});
