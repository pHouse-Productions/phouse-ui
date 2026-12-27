// @vitest-environment happy-dom
import X from "lucide-react-native/icons/x";
import { Pressable } from "react-native";
import { describe, expect, it, vi } from "vitest";
import {
  Badge,
  Button,
  IconButton,
  RecordTable,
  themePresets,
  UIProvider,
  type ButtonProps,
  type IconButtonProps,
} from "../index";
import { getRole, getTestId } from "../testing/queries";
import { press, render } from "../testing/render";
import { getButtonColors } from "./buttonColors";

type Shared = Partial<Omit<ButtonProps & IconButtonProps, "ref" | "styles">>;
const kinds = [
  {
    kind: "Button",
    draw: (props: Shared) => (
      <Button testID="it" {...props}>
        Archive
      </Button>
    ),
  },
  {
    kind: "IconButton",
    draw: (props: Shared) => (
      <IconButton testID="it" icon={X} aria-label="Archive" {...props} />
    ),
  },
];

describe.each(kinds)("$kind", ({ draw }) => {
  it("passes the press event on", () => {
    const onPress = vi.fn();
    render(<UIProvider>{draw({ onPress })}</UIProvider>);
    press(getTestId("it"));
    expect(onPress).toHaveBeenCalledTimes(1);
    expect(onPress.mock.calls[0]?.[0]).toHaveProperty("nativeEvent");
  });

  it.each([
    ["ready", {}, 1],
    ["disabled", { disabled: true }, 0],
    ["loading", { loading: true }, 0],
  ])("keeps a press to itself while %s", (_state, props, presses) => {
    const onPress = vi.fn();
    const onRowPress = vi.fn();
    const onDomClick = vi.fn();
    const { container } = render(
      <UIProvider>
        <Pressable onPress={onRowPress}>
          {draw({ onPress, stopPropagation: true, ...props })}
        </Pressable>
      </UIProvider>,
    );
    container.addEventListener("click", onDomClick);
    press(getTestId("it"));
    // The icon or the words inside can be what the pointer hits.
    press(getTestId("it").firstElementChild);
    expect(onPress).toHaveBeenCalledTimes(presses * 2);
    expect(onRowPress).not.toHaveBeenCalled();
    if (presses === 0) expect(onDomClick).not.toHaveBeenCalled();
  });

  it("has a tooltip that comes and goes", () => {
    const view = render(<UIProvider>{draw({ title: "Hide it" })}</UIProvider>);
    expect(getTestId("it").title).toBe("Hide it");
    view.rerender(<UIProvider>{draw({})}</UIProvider>);
    expect(getTestId("it").hasAttribute("title")).toBe(false);
  });

  it("says and shows whether it is on", () => {
    const view = render(
      <UIProvider>{draw({ variant: "outline", pressed: false })}</UIProvider>,
    );
    const fill = () => getComputedStyle(getTestId("it")).backgroundColor;
    const off = fill();
    expect(getTestId("it").getAttribute("aria-pressed")).toBe("false");
    view.rerender(
      <UIProvider>{draw({ variant: "outline", pressed: true })}</UIProvider>,
    );
    expect(getTestId("it").getAttribute("aria-pressed")).toBe("true");
    expect(fill()).not.toBe(off);
    view.rerender(<UIProvider>{draw({ variant: "outline" })}</UIProvider>);
    expect(getTestId("it").hasAttribute("aria-pressed")).toBe(false);
  });

  it("still gives its element to a ref", () => {
    const seen = vi.fn();
    const ref = (node: unknown) => {
      seen(node);
    };
    render(
      <UIProvider>
        {draw({})}
        <Button ref={ref}>Other</Button>
      </UIProvider>,
    );
    expect(seen).toHaveBeenCalledWith(getRole("button", "Other"));
  });
});

it("never opens the row from a button in a cell, even a disabled one", () => {
  const onRowPress = vi.fn();
  render(
    <UIProvider>
      <RecordTable
        aria-label="Jobs"
        rows={[{ id: "J-1" }]}
        columns={[
          {
            key: "id",
            header: "Id",
            value: ({ id }) => id,
            render: () => (
              <IconButton
                icon={X}
                aria-label="Remove"
                stopPropagation
                disabled
              />
            ),
          },
        ]}
        getRowId={({ id }) => id}
        onRowPress={onRowPress}
      />
    </UIProvider>,
  );
  press(getRole("button", "Remove").firstElementChild);
  expect(onRowPress).not.toHaveBeenCalled();
});

describe("the danger tone", () => {
  const { colors } = themePresets.executiveLight;
  const rest = { hovered: false, pressed: false, disabled: false };

  it("turns quiet buttons red without filling them", () => {
    expect(getButtonColors(colors, "outline", rest, "danger")).toEqual({
      background: colors.surface,
      border: colors.danger,
      content: colors.dangerText,
    });
    expect(getButtonColors(colors, "ghost", rest, "danger")).toMatchObject({
      background: "transparent",
      content: colors.dangerText,
    });
  });

  it("leaves the danger variant and the default tone as they were", () => {
    const danger = getButtonColors(colors, "danger", rest);
    expect(danger.background).toBe(colors.danger);
    expect(getButtonColors(colors, "primary", rest, "danger")).toEqual(danger);
    expect(getButtonColors(colors, "outline", rest).content).toBe(colors.text);
  });
});

describe("Badge", () => {
  const show = (badge: Parameters<typeof Badge>[0]) => {
    const { container } = render(
      <UIProvider>
        <Badge {...badge} style={{ opacity: 0.9 }} />
      </UIProvider>,
    );
    const root = [...container.querySelectorAll("div")].find(
      (element) => getComputedStyle(element).opacity === "0.9",
    );
    if (!root) throw new Error("No badge");
    return root;
  };
  const isClear = (element: Element) =>
    /^$|transparent|, 0(\.0+)?\)$/.test(
      getComputedStyle(element).backgroundColor,
    );

  it("has a fill and no dot by default", () => {
    const badge = show({ children: "Late", tone: "danger" });
    expect(isClear(badge)).toBe(false);
    expect(badge.children).toHaveLength(1);
  });

  it("is only a dot and words with the dot variant", () => {
    const badge = show({ children: "Late", tone: "danger", variant: "dot" });
    expect(isClear(badge)).toBe(true);
    expect(badge.children).toHaveLength(2);
    expect(badge.firstElementChild && isClear(badge.firstElementChild)).toBe(
      false,
    );
    expect(badge.textContent).toBe("Late");
  });

  it("shows an icon in place of the dot", () => {
    const badge = show({ children: "Late", variant: "dot", icon: X });
    expect(badge.children).toHaveLength(2);
    expect(badge.querySelector("svg")).not.toBeNull();
  });
});
