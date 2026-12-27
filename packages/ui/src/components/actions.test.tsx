// @vitest-environment happy-dom
import X from "lucide-react-native/icons/x";
import { describe, expect, it, vi } from "vitest";
import {
  ActionMenu,
  ScreenHeader,
  UIProvider,
  orderActions,
  splitActions,
  type HeaderAction,
  type MenuAction,
} from "../index";
import { getRole, getTestId, queryTestId, wait } from "../testing/queries";
import {
  focus,
  press,
  pressKey,
  render,
  setWindowWidth,
} from "../testing/render";

const noop = () => {};
const action = (
  id: string,
  more: Partial<HeaderAction> = {},
): HeaderAction => ({ id, label: id, onPress: noop, ...more });
const ids = (actions: readonly MenuAction[]) => actions.map(({ id }) => id);
const focused = () => document.activeElement?.getAttribute("aria-label");

describe("action order", () => {
  const actions = [
    action("delete", { destructive: true }),
    action("low"),
    action("top", { priority: 5 }),
    action("mid", { priority: 2 }),
  ];
  it("goes by priority, with destructive last", () => {
    expect(ids(orderActions(actions))).toEqual(["top", "mid", "low", "delete"]);
  });
  it("keeps the most important as buttons", () => {
    const { inline, overflow } = splitActions(actions, 2);
    expect(ids(inline)).toEqual(["top", "mid"]);
    expect(ids(overflow)).toEqual(["low", "delete"]);
  });
  it("puts a destructive action in the menu, even with room to spare", () => {
    expect(ids(splitActions(actions, 9).overflow)).toEqual(["delete"]);
  });
  it("gives a destructive action with a priority a button, at the end", () => {
    const prioritized = [
      action("delete", { destructive: true, priority: 9 }),
      action("edit"),
      action("copy"),
    ];
    const { inline, overflow } = splitActions(prioritized, 2);
    expect(ids(inline)).toEqual(["edit", "delete"]);
    expect(ids(overflow)).toEqual(["copy"]);
  });
});

describe("ActionMenu", () => {
  const mount = (onPress = vi.fn()) => {
    render(
      <UIProvider>
        <ActionMenu
          testID="more"
          actions={[
            action("Delete", { destructive: true, onPress }),
            action("Edit", { onPress }),
            action("Locked", { disabled: true, onPress }),
            action("Copy", { onPress }),
          ]}
        />
      </UIProvider>,
    );
    focus(getTestId("more"));
    return onPress;
  };
  const key = (name: string) =>
    pressKey(name, document.activeElement ?? document.body);

  it("moves with the arrow keys, Home and End, past disabled items", async () => {
    mount();
    press(getTestId("more"));
    await wait();
    expect(getRole("menu", "More actions")).toBeDefined();
    expect(focused()).toBe("Edit");
    key("ArrowDown");
    expect(focused()).toBe("Copy");
    key("ArrowDown");
    expect(focused()).toBe("Delete");
    key("ArrowDown");
    expect(focused()).toBe("Edit");
    key("ArrowUp");
    expect(focused()).toBe("Delete");
    key("Home");
    expect(focused()).toBe("Edit");
    key("End");
    expect(focused()).toBe("Delete");
  });

  it("gives the focus back on Escape", async () => {
    const onPress = mount();
    key("ArrowUp");
    await wait();
    expect(focused()).toBe("Delete");
    key("Escape");
    expect(document.activeElement).toBe(getTestId("more"));
    expect(onPress).not.toHaveBeenCalled();
  });

  it.each(["Enter", " "])(
    "runs the item on %j and gives the focus back",
    async (name) => {
      const onPress = mount();
      press(getTestId("more"));
      await wait();
      key(name);
      expect(onPress).toHaveBeenCalledTimes(1);
      expect(document.activeElement).toBe(getTestId("more"));
    },
  );

  it("is a bottom sheet on a phone", async () => {
    setWindowWidth(390);
    const onPress = mount();
    press(getTestId("more"));
    await wait();
    expect(queryTestId("bottom-sheet")).not.toBeNull();
    press(getRole("menuitem", "Copy"));
    expect(onPress).toHaveBeenCalledTimes(1);
    // The sheet slides away before it unmounts.
    await wait(400);
    expect(queryTestId("bottom-sheet")).toBeNull();
  });
});

describe("ScreenHeader", () => {
  const actions = [
    action("Create", { priority: 9, icon: X }),
    action("Export", { priority: 3 }),
    action("Print", { priority: 2 }),
    action("Share", { priority: 1 }),
    action("Copy"),
    action("Archive", { destructive: true }),
  ];
  const buttonNames = () =>
    [...getTestId("screen-header").querySelectorAll("button")].map((button) =>
      button.getAttribute("aria-label"),
    );
  const header = (props = {}) => (
    <UIProvider>
      <ScreenHeader
        title="Jobs"
        back={{ label: "Back to sites", onPress: noop }}
        actions={actions}
        aiAction={{ id: "ai", label: "Ask", onPress: noop }}
        {...props}
      />
    </UIProvider>
  );

  it.each([
    [390, ["Create"]],
    [800, ["Create", "Export", "Print"]],
    [1280, ["Create", "Export", "Print", "Share"]],
  ])("fits its buttons to %ipx", (width, inline) => {
    setWindowWidth(width);
    render(header());
    // The assistant is always there, whatever moves into "More".
    expect(buttonNames()).toEqual([
      "Back to sites",
      "Ask",
      ...inline,
      "More actions",
    ]);
  });

  it("takes its own limit, for all sizes or for one", () => {
    const view = render(header({ maxSlots: 0 }));
    expect(buttonNames()).toEqual(["Back to sites", "Ask", "More actions"]);
    view.rerender(header({ maxSlots: { desktop: 1, phone: 0 } }));
    expect(buttonNames()).toContain("Create");
    expect(buttonNames()).not.toContain("Export");
  });

  it("offers the whole title when it is cut off", () => {
    vi.spyOn(HTMLElement.prototype, "scrollWidth", "get").mockReturnValue(500);
    vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(100);
    render(header({ title: "A very long title" }));
    expect(getTestId("header-title").title).toBe("A very long title");
    vi.restoreAllMocks();
  });
});
