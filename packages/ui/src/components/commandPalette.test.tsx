// @vitest-environment happy-dom
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import {
  CommandPalette,
  UIProvider,
  useKeyboardShortcut,
  type Command,
} from "../index";
import { getRole, queryRole } from "../testing/queries";
import {
  press,
  pressKey,
  render,
  setWindowWidth,
  type,
} from "../testing/render";

const run = vi.fn();
const command = (id: string, more?: Partial<Command>): Command => ({
  id,
  label: id,
  onSelect: () => run(id),
  ...more,
});
const commands = [
  command("Archive", { group: "Issue", disabled: true }),
  command("Assign", { group: "Issue", keywords: ["owner"], shortcut: "a" }),
  command("Settings", { group: "Go to", badge: "New" }),
  command("Close", { group: "Issue", shortcut: " " }),
];

const App = () => {
  const [isOpen, setOpen] = useState(false);
  useKeyboardShortcut("mod+k", () => setOpen(!isOpen), {
    allowInInputs: true,
    allowInOverlays: true,
  });
  return (
    <CommandPalette
      visible={isOpen}
      onClose={() => setOpen(false)}
      commands={commands}
    />
  );
};
const search = () => document.querySelector("input")!;
const active = () =>
  document
    .getElementById(search().getAttribute("aria-activedescendant") ?? "")
    ?.getAttribute("aria-label");
const open = () => {
  run.mockClear();
  render(
    <UIProvider reducedMotion>
      <App />
    </UIProvider>,
  );
  pressKey("k", document.body, { ctrlKey: true });
};

describe("CommandPalette", () => {
  it("opens on its shortcut, moves with the arrows and runs on Enter", () => {
    open();
    expect(document.activeElement).toBe(search());
    // Groups stay together, and a command that is off is passed over.
    expect(active()).toBe("Assign");
    pressKey("ArrowDown", search());
    expect(active()).toBe("Close");
    pressKey("ArrowDown", search());
    expect(active()).toBe("Settings");
    pressKey("Enter", search());
    expect(run.mock.calls).toEqual([["Settings"]]);
    expect(queryRole("dialog", "Commands")).toBeUndefined();
  });

  it("finds by keyword and group, and says when nothing fits", () => {
    open();
    type(search(), "issue OWN");
    expect(
      [...document.querySelectorAll('[role="option"]')].map((option) =>
        option.getAttribute("aria-label"),
      ),
    ).toEqual(["Assign"]);
    type(search(), "zebra");
    expect(getRole("dialog", "Commands").textContent).toContain(
      "No matches for “zebra”",
    );
    pressKey("Enter", search());
    expect(run).not.toHaveBeenCalled();
    pressKey("k", search(), { ctrlKey: true });
    expect(queryRole("dialog", "Commands")).toBeUndefined();
  });

  it("runs on a tap, and shows keys only where there is a keyboard", () => {
    open();
    expect(getRole("option", "Assign").textContent).toContain("A");
    expect(
      getRole("option", "Assign").querySelector("[aria-hidden]"),
    ).toBeTruthy();
    // A blank shortcut is no shortcut.
    expect(
      getRole("option", "Close").querySelector("[aria-hidden]"),
    ).toBeNull();
    setWindowWidth(390);
    expect(
      getRole("option", "Assign").querySelector("[aria-hidden]"),
    ).toBeNull();
    press(getRole("option", "Archive"));
    expect(run).not.toHaveBeenCalled();
    press(getRole("option", "Close"));
    expect(run.mock.calls).toEqual([["Close"]]);
  });
});
