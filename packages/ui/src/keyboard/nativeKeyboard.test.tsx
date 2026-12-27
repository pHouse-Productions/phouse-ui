// @vitest-environment happy-dom
import { act, type ReactNode } from "react";
import { Keyboard } from "react-native";
import { SafeAreaInsetsContext } from "react-native-safe-area-context";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { Button } from "../components/Button";
import { Drawer } from "../components/Drawer";
import { RecordDetailView } from "../components/RecordDetailView";
import { Text } from "../components/Text";
import { getTestId } from "../testing/queries";
import { render, setWindowWidth } from "../testing/render";
import { ThemeProvider } from "../theme/ThemeProvider";
import { movingKeyboardFrame, KeyboardFrameContext } from "./KeyboardFrame";
import { KeyboardSafeView } from "./KeyboardSafeView";
import { KeyboardStickyFooter } from "./KeyboardStickyFooter";

const keyboard = vi.hoisted(() => {
  const listeners = new Map<string, (event: object) => void>();
  return {
    listeners,
    scheduleLayoutAnimation: vi.fn(),
    metrics: () => undefined,
    addListener: (name: string, listener: (event: object) => void) => {
      const key = `${name}-${listeners.size}`;
      listeners.set(key, listener);
      return { remove: () => listeners.delete(key) };
    },
  };
});
const pull = vi.hoisted(() => ({
  refreshing: false,
  start: (): void => undefined,
}));
// Plays an iPhone: 844pt tall, with the keyboard's top at 500.
vi.mock("react-native", async (load) => ({
  ...(await load<object>()),
  Keyboard: keyboard,
  RefreshControl: ({
    refreshing,
    onRefresh,
    children,
  }: {
    refreshing: boolean;
    onRefresh: () => void;
    children: ReactNode;
  }) => {
    pull.refreshing = refreshing;
    pull.start = onRefresh;
    return children;
  },
}));
vi.mock("../platform/web", async (load) => ({
  ...(await load<object>()),
  isWeb: false,
  isIos: true,
}));

const emit = (name: string, screenY = 500) =>
  act(async () => {
    const event = {
      duration: 250,
      easing: "keyboard",
      endCoordinates: {
        screenX: 0,
        screenY,
        width: 390,
        height: 844 - Math.min(screenY, 500),
      },
    };
    for (const [key, listener] of keyboard.listeners)
      if (key.startsWith(`${name}-`)) listener(event);
    // Boxes report their place on the next tick.
    await new Promise((resolve) => setTimeout(resolve, 5));
  });
const insets = { top: 47, right: 0, bottom: 34, left: 0 };
const mount = (node: ReactNode) =>
  render(
    <ThemeProvider>
      <SafeAreaInsetsContext.Provider value={insets}>
        {node}
      </SafeAreaInsetsContext.Provider>
    </ThemeProvider>,
  );
const paddingOf = (zIndex: number) => {
  const box = [...document.querySelectorAll("*")].find(
    (element) => getComputedStyle(element).zIndex === String(zIndex),
  );
  return box && getComputedStyle(box).paddingBottom;
};
const footer = (
  <KeyboardStickyFooter style={{ paddingBottom: 0, zIndex: 2 }}>
    {null}
  </KeyboardStickyFooter>
);

describe("with an iPhone keyboard", () => {
  beforeEach(() => {
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockReturnValue(
      new DOMRect(0, 0, 390, 844),
    );
  });

  it("swaps the safe area for the keyboard's height, and back", async () => {
    mount(<KeyboardSafeView style={{ zIndex: 1 }}>{null}</KeyboardSafeView>);
    expect(paddingOf(1)).toBe("34px");
    await emit("keyboardWillShow");
    expect(paddingOf(1)).toBe("344px");
    expect(Keyboard.scheduleLayoutAnimation).toHaveBeenCalled();
    await emit("keyboardWillHide");
    expect(paddingOf(1)).toBe("34px");
  });

  it("follows a keyboard that changes height while it is open", async () => {
    mount(<KeyboardSafeView style={{ zIndex: 1 }}>{null}</KeyboardSafeView>);
    await emit("keyboardWillShow");
    await emit("keyboardWillChangeFrame", 440);
    expect(paddingOf(1)).toBe("404px");
    await emit("keyboardWillHide", 900);
    await emit("keyboardWillChangeFrame", 900);
    expect(paddingOf(1)).toBe("34px");
  });

  it("lifts a footer once inside a safe view", async () => {
    mount(
      <KeyboardSafeView scrollable={false} style={{ zIndex: 1 }}>
        {footer}
      </KeyboardSafeView>,
    );
    expect([paddingOf(1), paddingOf(2)]).toEqual(["0px", "34px"]);
    await emit("keyboardWillShow");
    expect([paddingOf(1), paddingOf(2)]).toEqual(["344px", "0px"]);
  });

  it("lifts a footer on its own", async () => {
    mount(footer);
    await emit("keyboardWillShow");
    expect(paddingOf(2)).toBe("344px");
  });

  it("leaves the work to a sheet around it", async () => {
    mount(
      <KeyboardFrameContext.Provider value={movingKeyboardFrame}>
        <KeyboardSafeView scrollable={false} style={{ zIndex: 1 }}>
          {footer}
        </KeyboardSafeView>
      </KeyboardFrameContext.Provider>,
    );
    expect([paddingOf(1), paddingOf(2)]).toEqual(["0px", "0px"]);
    await emit("keyboardWillShow");
    expect([paddingOf(1), paddingOf(2)]).toEqual(["0px", "0px"]);
  });
});

describe("docked Drawer on a tablet", () => {
  beforeEach(() => {
    setWindowWidth(1024);
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockReturnValue(
      new DOMRect(0, 0, 1024, 844),
    );
  });

  const drawerPadding = () =>
    getComputedStyle(getTestId("docked-drawer")).paddingBottom;

  it("handles safe area and keyboard lift for RecordDetailView without doubling", async () => {
    mount(
      <Drawer
        visible
        docked
        hideHeader
        scrollable={false}
        onClose={() => undefined}
        title="Job"
      >
        <RecordDetailView
          title="Job"
          footer={<Button>Save</Button>}
          styles={{
            root: { zIndex: 1 },
            footer: { paddingBottom: 0, zIndex: 2 },
          }}
        />
      </Drawer>,
    );
    expect([drawerPadding(), paddingOf(1), paddingOf(2)]).toEqual([
      "34px",
      "0px",
      "0px",
    ]);
    await emit("keyboardWillShow");
    expect([drawerPadding(), paddingOf(1), paddingOf(2)]).toEqual([
      "344px",
      "0px",
      "0px",
    ]);
    await emit("keyboardWillHide");
    expect([drawerPadding(), paddingOf(1), paddingOf(2)]).toEqual([
      "34px",
      "0px",
      "0px",
    ]);
  });

  it("handles safe area and keyboard lift for its own footer", async () => {
    mount(
      <Drawer
        visible
        docked
        onClose={() => undefined}
        title="Edit"
        footer={<Button>Save</Button>}
      >
        <Text>Field</Text>
      </Drawer>,
    );
    expect(drawerPadding()).toBe("34px");
    await emit("keyboardWillShow");
    expect(drawerPadding()).toBe("344px");
    await emit("keyboardWillHide");
    expect(drawerPadding()).toBe("34px");
  });

  it("defers to an outer KeyboardSafeView without doubling padding", async () => {
    mount(
      <KeyboardSafeView scrollable={false} style={{ zIndex: 1 }}>
        <Drawer visible docked onClose={() => undefined} title="Inspector">
          <Text>Field</Text>
        </Drawer>
      </KeyboardSafeView>,
    );
    expect([paddingOf(1), drawerPadding()]).toEqual(["34px", "0px"]);
    await emit("keyboardWillShow");
    expect([paddingOf(1), drawerPadding()]).toEqual(["344px", "0px"]);
    await emit("keyboardWillHide");
    expect([paddingOf(1), drawerPadding()]).toEqual(["34px", "0px"]);
  });
});

describe("pull to refresh", () => {
  it.each([
    ["finishes", true, () => Promise.resolve()],
    ["fails", true, () => Promise.reject(new Error("Offline"))],
    [
      "throws at once",
      false, // It is over before anything can draw.
      () => {
        throw new Error("Offline");
      },
    ],
  ])("stops the spinner when the refresh %s", async (_name, spins, answer) => {
    // An unhandled rejection would fail the whole run.
    const onRefresh = vi.fn(answer);
    mount(<KeyboardSafeView onRefresh={onRefresh}>{null}</KeyboardSafeView>);
    act(() => pull.start());
    expect(onRefresh).toHaveBeenCalledTimes(1);
    expect(pull.refreshing).toBe(spins);
    await act(() => new Promise((resolve) => setTimeout(resolve, 5)));
    expect(pull.refreshing).toBe(false);
  });
});
