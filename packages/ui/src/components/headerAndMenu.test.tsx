// @vitest-environment happy-dom
import { describe, expect, it, vi } from "vitest";
import {
  Badge,
  ScreenHeader,
  SideMenu,
  Text,
  UIProvider,
  type ScreenHeaderProps,
  type SideMenuProps,
  type SideMenuSection,
} from "../index";
import { getRole, getTestId, queryTestId } from "../testing/queries";
import { press, render, reportWidth, type } from "../testing/render";

describe("ScreenHeader", () => {
  const header = (props: Partial<ScreenHeaderProps> = {}) => (
    <UIProvider>
      <ScreenHeader
        title="Harbor Point Tower"
        badges={<Badge>Active</Badge>}
        {...props}
      />
    </UIProvider>
  );
  const besideTitle = () =>
    getTestId("header-title").parentElement?.contains(
      getTestId("header-badges"),
    );

  it("cuts the title after one line, or after as many as you say", () => {
    const view = render(header());
    const title = () => getComputedStyle(getTestId("header-title"));
    expect(title().whiteSpace).toBe("nowrap");
    view.rerender(header({ titleNumberOfLines: 2 }));
    expect(title().whiteSpace).not.toBe("nowrap");
  });

  it("puts badges under the title when asked, or when narrow", () => {
    const view = render(header());
    reportWidth(getTestId("screen-header"), 400);
    expect(besideTitle()).toBe(true);
    view.rerender(header({ badgesPosition: "below" }));
    expect(besideTitle()).toBe(false);
    view.rerender(header({ badgesPosition: "auto" }));
    expect(besideTitle()).toBe(false);
    reportWidth(getTestId("screen-header"), 1000);
    expect(besideTitle()).toBe(true);
  });

  it("announces a subtitle only when asked, and before there is one", () => {
    const view = render(header({ subtitle: "3 open" }));
    expect(queryTestId("header-live")).toBeNull();
    view.rerender(header({ announceSubtitle: true }));
    const region = getTestId("header-live");
    expect(region.getAttribute("aria-live")).toBe("polite");
    view.rerender(header({ announceSubtitle: true, subtitle: "4 open" }));
    expect(getTestId("header-live")).toBe(region);
    expect(region.textContent).toBe("4 open");
  });

  it("closes instead of going back", () => {
    const back = vi.fn();
    const view = render(header({ back }));
    const arrow = getRole("button", "Back").innerHTML;
    view.rerender(header({ back, backIcon: "close" }));
    expect(getRole("button", "Close").innerHTML).not.toBe(arrow);
    press(getTestId("header-back"));
    // Handlers from before 0.1.3 never got an argument.
    expect(back).toHaveBeenCalledExactlyOnceWith();
    view.rerender(
      header({
        back: { label: "Close job", onPress: back },
        backIcon: "close",
      }),
    );
    getRole("button", "Close job");
  });
});

describe("SideMenu", () => {
  const sections: SideMenuSection[] = [
    { items: [{ id: "today", label: "Today" }] },
    {
      title: "Office",
      collapsible: true,
      defaultOpen: false,
      count: 1204,
      items: [
        { id: "invoices", label: "Invoices" },
        { id: "crew", label: "Crew" },
      ],
    },
    {
      title: "Reports",
      collapsible: true,
      count: 2,
      badge: "New",
      items: [{ id: "costs", label: "Costs" }],
    },
  ];
  const menu = (props: Partial<SideMenuProps> = {}) => (
    <UIProvider reducedMotion>
      <SideMenu sections={sections} {...props} />
    </UIProvider>
  );
  const shown = () =>
    [...document.querySelectorAll('[data-testid^="side-menu-item-"]')]
      .filter((item) => item.closest("[inert]") === null)
      .map((item) => item.getAttribute("aria-label"));

  it("counts on a closed group, and a badge wins", () => {
    render(menu());
    const office = getTestId("side-menu-section-Office");
    expect(office.getAttribute("aria-expanded")).toBe("false");
    expect(office.textContent).toBe("Office1,204");
    expect(office.getAttribute("aria-label")).toBe("Office, 1,204");
    expect(getTestId("side-menu-section-Reports").textContent).toBe(
      "ReportsNew",
    );
  });

  it("has no search unless asked, and keeps the top slot", () => {
    const view = render(menu({ topSlot: <Text>Mine</Text> }));
    expect(queryTestId("side-menu-search")).toBeNull();
    view.rerender(menu({ topSlot: <Text>Mine</Text>, searchable: true }));
    expect(queryTestId("side-menu-search")).not.toBeNull();
    expect(document.body.textContent).toContain("Mine");
  });

  it("finds items in closed groups, by name or by group", () => {
    render(menu({ searchable: true, searchPlaceholder: "Find a page" }));
    const field = getTestId("side-menu-search");
    expect(field.getAttribute("aria-label")).toBe("Find a page");
    expect(shown()).toEqual(["Today", "Costs"]);
    type(field, "inv");
    expect(shown()).toEqual(["Invoices"]);
    type(field, "office");
    expect(shown()).toEqual(["Invoices", "Crew"]);
    type(field, "zzz");
    expect(queryTestId("side-menu-no-matches")).not.toBeNull();
    type(field, "");
    expect(shown()).toEqual(["Today", "Costs"]);
  });

  it("only asks when the search is controlled", () => {
    const onSearchChange = vi.fn();
    render(menu({ searchable: true, searchValue: "cre", onSearchChange }));
    expect(shown()).toEqual(["Crew"]);
    type(getTestId("side-menu-search"), "to");
    expect(onSearchChange).toHaveBeenCalledExactlyOnceWith("to");
    expect(shown()).toEqual(["Crew"]);
  });

  it("shows every item in the rail, whatever was typed", () => {
    render(menu({ searchable: true, searchValue: "cre", collapsed: true }));
    expect(shown()).toEqual(["Today", "Invoices", "Crew", "Costs"]);
  });

  it("keeps footer items at the bottom, through a search", () => {
    const onSelectItem = vi.fn();
    render(
      menu({
        searchable: true,
        searchValue: "crew",
        footerItems: [{ id: "help", label: "Help" }],
        footer: <Text>Acme</Text>,
        activeId: "help",
        onSelectItem,
      }),
    );
    expect(getTestId("side-menu-footer-items").textContent).toBe("Help");
    const help = getTestId("side-menu-item-help");
    expect(help.getAttribute("aria-current")).toBe("page");
    press(help);
    expect(onSelectItem).toHaveBeenCalledWith({ id: "help", label: "Help" });
    expect(document.body.textContent).toContain("Acme");
  });
});
