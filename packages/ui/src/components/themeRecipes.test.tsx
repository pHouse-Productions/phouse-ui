// @vitest-environment happy-dom
import X from "lucide-react-native/icons/x";
import { act, type ReactNode } from "react";
import { describe, expect, it } from "vitest";
import * as ui from "../index";
import { press, render } from "../testing/render";

const noop = () => {};
const never = () => {
  throw new Error("Not found");
};
const byTestId = (id: string) =>
  document.querySelector<HTMLElement>(`[data-testid="${id}"]`) ?? never();
const byText = (text: string) =>
  [...document.querySelectorAll<HTMLElement>("*")].findLast(
    (element) => element.textContent === text,
  ) ?? never();
const css = (element: Element) => getComputedStyle(element);
const mount = (node: ReactNode, overrides: ui.ThemeOverrides) =>
  render(
    <ui.UIProvider preset={ui.createTheme("executiveLight", overrides)}>
      {node}
    </ui.UIProvider>,
  );
/** Marks a slot, so a test can see where it landed. */
const mark = (zIndex: number) => ({ zIndex });
const hasMark = (value: number) =>
  [...document.querySelectorAll("*")].some(
    (element) => css(element).zIndex === String(value),
  );

describe("field recipes", () => {
  const field = {
    control: { ...mark(1), borderWidth: 0, borderBottomWidth: 2 },
    controlInvalid: mark(2),
    controlDisabled: mark(3),
    inputDisabled: { color: "rgb(1, 2, 3)" },
  };

  it("can underline a field in place of boxing it", () => {
    mount(<ui.Input value="" onChangeText={noop} testID="field" />, {
      components: { Input: field },
    });
    const box = [...document.querySelectorAll("*")].find(
      (element) => css(element).zIndex === "1",
    );
    expect(css(box ?? never()).borderTopWidth).toBe("0px");
    expect(css(box ?? never()).borderBottomWidth).toBe("2px");
  });

  it("has a slot for each state", () => {
    mount(<ui.Input value="" onChangeText={noop} error="Too short" />, {
      components: { Input: field },
    });
    expect(hasMark(2)).toBe(true);
    expect(hasMark(3)).toBe(false);
  });

  it("dims typed text while disabled", () => {
    mount(<ui.Input value="HP-1" onChangeText={noop} disabled />, {
      components: { Input: field },
    });
    expect(hasMark(3)).toBe(true);
    expect(css(document.querySelector("input") ?? never()).color).toBe(
      "rgba(1, 2, 3, 1.00)",
    );
  });

  it("tells a select's placeholder from its value", () => {
    const components = {
      Select: {
        value: { color: "rgb(1, 1, 1)" },
        placeholder: { color: "rgb(2, 2, 2)" },
      },
    };
    const options = [{ value: "a", label: "Alpha" }];
    mount(
      <>
        <ui.Select
          aria-label="Empty"
          options={options}
          value={null}
          placeholder="Pick"
          onValueChange={noop}
        />
        <ui.Select
          aria-label="Full"
          options={options}
          value="a"
          onValueChange={noop}
        />
      </>,
      { components },
    );
    expect(css(byText("Pick")).color).toBe("rgba(2, 2, 2, 1.00)");
    expect(css(byText("Alpha")).color).toBe("rgba(1, 1, 1, 1.00)");
  });
});

describe("button recipes", () => {
  it("gives a button a solid lip and square corners", () => {
    const lip = ui.createShadow({
      color: "#111111",
      opacity: 1,
      x: 4,
      y: 4,
      blur: 0,
    });
    mount(<ui.Button testID="save">Save</ui.Button>, {
      radii: { md: 0 },
      components: { Button: { primary: ui.getShadowStyle(lip) } },
    });
    const button = css(byTestId("save"));
    expect(button.boxShadow).toBe("4px 4px 0px #111111");
    expect(button.borderTopLeftRadius).toBe("0px");
  });

  it("styles icon buttons by variant and state", () => {
    mount(
      <ui.IconButton icon={X} aria-label="Close" variant="outline" disabled />,
      {
        components: {
          IconButton: {
            outline: mark(4),
            ghost: mark(5),
            disabled: { top: 6 },
          },
        },
      },
    );
    const [button] = document.querySelectorAll('[role="button"]');
    expect(css(button ?? never()).zIndex).toBe("4");
    expect(css(button ?? never()).top).toBe("6px");
  });
});

it("styles a badge by tone", () => {
  mount(
    <>
      <ui.Badge tone="warning">Hold</ui.Badge>
      <ui.Badge>Draft</ui.Badge>
    </>,
    { components: { Badge: { warning: mark(7), danger: mark(8) } } },
  );
  expect(hasMark(7)).toBe(true);
  expect(hasMark(8)).toBe(false);
});

it("stripes every second table row and styles the header", () => {
  mount(
    <ui.RecordTable
      aria-label="Jobs"
      rows={["a", "b", "c"]}
      columns={[{ key: "id", header: "Id", value: (row) => row }]}
      getRowId={(row) => row}
      searchable={false}
    />,
    {
      components: {
        RecordTable: {
          headerCell: mark(9),
          rowAlternate: mark(10),
          cardAlternate: mark(10),
        },
      },
    },
  );
  expect(
    [...document.querySelectorAll('[role="row"]')].map(
      (row) => css(row).zIndex === "10",
    ),
  ).toEqual([false, false, true, false]);
  expect(
    css(document.querySelector('[role="columnheader"]') ?? never()).zIndex,
  ).toBe("9");
});

it("slides a switch knob to the far edge of a custom track", () => {
  mount(<ui.Switch label="On" value onValueChange={noop} />, {
    components: {
      Switch: {
        track: { width: 60, padding: 3, borderWidth: 2 },
        knob: { width: 20 },
        knobOn: mark(11),
      },
    },
  });
  const knob = [...document.querySelectorAll("*")].find(
    (element) => css(element).zIndex === "11",
  );
  // 60 wide, less 2 x (3 padding + 2 border), less the 20 knob.
  expect(css(knob ?? never()).transform).toContain("30px");
});

it("sets capitals and a face for one text variant", () => {
  mount(<ui.Text variant="caption">Due</ui.Text>, {
    fonts: { mono: { "400": "Mono_400" } },
    typography: { caption: { textTransform: "uppercase", face: "mono" } },
  });
  expect(css(byText("Due")).textTransform).toBe("uppercase");
  expect(css(byText("Due")).fontFamily).toContain("Mono_400");
});

describe("theme regions", () => {
  const Probe = ({ id }: { id: string }) => (
    <ui.Text testID={id}>{ui.useTheme().isDark ? "dark" : "light"}</ui.Text>
  );
  const MenuDialog = () => {
    const { isOpen, open, close } = ui.useDisclosure();
    return (
      <>
        <Probe id="menu" />
        <ui.Button testID="open" onPress={open}>
          Open
        </ui.Button>
        <ui.Dialog visible={isOpen} onClose={close} title="Panel">
          <Probe id="overlay" />
        </ui.Dialog>
      </>
    );
  };
  const regions = { menu: { base: "midnight" } } as const;
  const shell = (
    <ui.AppShell
      mode="sidebar"
      sections={[{ items: [{ id: "a", label: "Alpha" }] }]}
      footer={<MenuDialog />}
    >
      <Probe id="page" />
    </ui.AppShell>
  );

  it("darkens the menu alone, and lets its overlays rejoin the page", async () => {
    mount(shell, { regions });
    expect(byTestId("menu").textContent).toBe("dark");
    expect(byTestId("page").textContent).toBe("light");
    await act(async () => press(byTestId("open")));
    expect(byTestId("overlay").textContent).toBe("light");
  });

  it("changes nothing for a theme without regions", () => {
    mount(shell, {});
    expect(byTestId("menu").textContent).toBe("light");
  });

  it.each([
    ["widens the full sidebar", false, "300px"],
    ["keeps the rail slim", true, "64px"],
  ])("%s", (_, collapsed, width) => {
    mount(
      <ui.AppShell
        mode="sidebar"
        collapsible
        collapsed={collapsed}
        sections={[{ items: [{ id: "a", label: "Alpha", icon: X }] }]}
      >
        {null}
      </ui.AppShell>,
      { components: { AppShell: { sidebarExpanded: { width: 300 } } } },
    );
    expect(css(byTestId("app-shell-sidebar")).width).toBe(width);
  });
});
