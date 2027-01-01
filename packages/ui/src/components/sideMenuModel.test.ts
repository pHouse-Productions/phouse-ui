import { describe, expect, it, vi } from "vitest";
import {
  findSideMenuItem,
  getSideMenuItemLabel,
  opensElsewhere,
  resolveShellLayout,
  selectSideMenuItem,
  type SideMenuSection,
} from "./sideMenuModel";

const sections: SideMenuSection[] = [
  { items: [{ id: "home", label: "Home" }] },
  { title: "Work", items: [{ id: "jobs", label: "Jobs", badge: 0 }] },
];

describe("side menu model", () => {
  it("picks a layout from the mode and width", () => {
    expect(resolveShellLayout("responsive", true)).toBe("sidebar");
    expect(resolveShellLayout("responsive", false)).toBe("drawer");
    expect(resolveShellLayout("drawer", true)).toBe("drawer");
    expect(resolveShellLayout("sidebar", false)).toBe("sidebar");
  });

  it("finds an item in any section", () => {
    expect(findSideMenuItem(sections, "jobs")?.label).toBe("Jobs");
    expect(findSideMenuItem(sections, "missing")).toBeUndefined();
    expect(findSideMenuItem(sections, undefined)).toBeUndefined();
  });

  it("reads the badge with the label, including zero", () => {
    expect(getSideMenuItemLabel({ id: "a", label: "Jobs" })).toBe("Jobs");
    expect(getSideMenuItemLabel({ id: "a", label: "Jobs", badge: 0 })).toBe(
      "Jobs, 0",
    );
  });

  it("runs the item's handler, then the menu's, unless disabled", () => {
    const calls: string[] = [];
    const item = { id: "a", label: "A", onSelect: () => calls.push("item") };
    selectSideMenuItem(item, ({ id }) => calls.push(id));
    expect(calls).toEqual(["item", "a"]);

    const onSelectItem = vi.fn();
    selectSideMenuItem({ ...item, disabled: true }, onSelectItem);
    expect(calls).toHaveLength(2);
    expect(onSelectItem).not.toHaveBeenCalled();
  });

  it("leaves modified clicks to the browser", () => {
    expect(opensElsewhere({ metaKey: true })).toBe(true);
    expect(opensElsewhere({ ctrlKey: true })).toBe(true);
    expect(opensElsewhere({ shiftKey: true })).toBe(true);
    expect(opensElsewhere({ button: 1 })).toBe(true);
    expect(opensElsewhere({ button: 2 })).toBe(true);
    expect(opensElsewhere({ button: 0 })).toBe(false);
    expect(opensElsewhere({})).toBe(false);
  });
});
