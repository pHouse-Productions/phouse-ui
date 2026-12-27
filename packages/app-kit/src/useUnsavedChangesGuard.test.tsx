// @vitest-environment happy-dom
import { act, useEffect } from "react";
import { BackHandler, Platform } from "react-native";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  getRole,
  getTestId,
  hermesMissing,
  press,
  queryRole,
  removeGlobals,
  render,
  renderApp,
  restoreGlobals,
  wait,
} from "./testing";
import { useBrowserBack } from "./useBrowserBack";
import {
  useUnsavedChangesGuard,
  type BlockedNavigation,
  type GuardedNavigation,
  type PreventRemoveHook,
  type UnsavedChangesGuard,
  type UnsavedChangesGuardOptions,
} from "./useUnsavedChangesGuard";

let guard: UnsavedChangesGuard;
const Screen = ({
  isDirty,
  ...options
}: UnsavedChangesGuardOptions & { isDirty: boolean }) => {
  guard = useUnsavedChangesGuard(isDirty, options);
  return guard.dialog;
};
const question = () => queryRole("alertdialog", "Leave without saving?");
const leave = async () => {
  press(getTestId("confirm-action"));
  await wait(200);
};
const stay = async () => {
  press(getRole("button", "Keep editing"));
  await wait(200);
};

/** A browser tab with a history, whose steps arrive later as in a real one. */
const createTab = (hasIndex: boolean) => {
  const tab = { index: 2, seen: [] as number[] };
  const step = (delta: number) => {
    tab.index += delta;
    window.dispatchEvent(new Event("popstate"));
  };
  vi.spyOn(window.history, "go").mockImplementation((delta = 0) => {
    setTimeout(() => act(() => step(delta)), 1);
  });
  vi.stubGlobal("navigation", undefined);
  Object.defineProperty(window, "navigation", {
    configurable: true,
    value: hasIndex
      ? {
          get currentEntry() {
            return { index: tab.index };
          },
          addEventListener: vi.fn(),
          removeEventListener: vi.fn(),
        }
      : undefined,
  });
  const router = () => tab.seen.push(tab.index);
  window.addEventListener("popstate", router);
  return {
    tab,
    press: (delta: number) => act(() => step(delta)),
    close: () => window.removeEventListener("popstate", router),
  };
};

describe.each([true, false])(
  "the browser's Back, with an index: %s",
  (hasIndex) => {
    it("stays on the page, asks, and goes back only after a yes", async () => {
      const browser = createTab(hasIndex);
      renderApp(<Screen isDirty />);
      browser.press(-1);
      await wait();
      expect(browser.tab).toEqual({ index: 2, seen: [] });
      expect(question()).toBeDefined();
      await stay();
      expect(browser.tab).toEqual({ index: 2, seen: [] });
      browser.press(-1);
      await wait();
      await leave();
      expect(browser.tab).toEqual({ index: 1, seen: [1] });
      expect(question()).toBeUndefined();
      browser.close();
    });

    it("leaves a clean page alone", async () => {
      const browser = createTab(hasIndex);
      renderApp(<Screen isDirty={false} />);
      browser.press(-1);
      expect(browser.tab.seen).toEqual([1]);
      expect(question()).toBeUndefined();
      browser.close();
    });

    it("lets a screen leave right after it saved", async () => {
      const browser = createTab(hasIndex);
      renderApp(<Screen isDirty />);
      act(() => guard.allowLeave());
      browser.press(-1);
      expect(browser.tab.seen).toEqual([1]);
      browser.close();
    });
  },
);

it("holds Forward back too, and a second press while it asks", async () => {
  const browser = createTab(true);
  renderApp(<Screen isDirty />);
  browser.press(1);
  await wait();
  expect(browser.tab.index).toBe(2);
  browser.press(-1);
  await wait();
  await leave();
  expect(browser.tab).toEqual({ index: 1, seen: [1] });
  browser.close();
});

describe("a router's own navigation", () => {
  const createNavigation = () => {
    const listeners = new Set<(event: BlockedNavigation) => void>();
    const left = vi.fn();
    const remove = (action = { type: "GO_BACK" }) => {
      let isPrevented = false;
      const event = {
        preventDefault: () => {
          isPrevented = true;
        },
        data: { action },
      };
      listeners.forEach((listener) => listener(event));
      if (!isPrevented) left(action);
    };
    const navigation = {
      addListener: (_type, listener) => {
        listeners.add(listener);
        return () => listeners.delete(listener);
      },
      dispatch: (action) => remove(action),
      setOptions: vi.fn(),
      isFocused: () => true,
      canGoBack: () => true,
      goBack: () => remove(),
    } satisfies GuardedNavigation;
    return { navigation, remove, left };
  };

  it("blocks beforeRemove, and repeats the same action after a yes", async () => {
    const { navigation, remove, left } = createNavigation();
    const view = renderApp(<Screen isDirty navigation={navigation} />);
    expect(navigation.setOptions).toHaveBeenLastCalledWith({
      gestureEnabled: false,
    });
    act(() => remove({ type: "POP_TO_TOP" }));
    await stay();
    expect(left).not.toHaveBeenCalled();
    act(() => remove({ type: "POP_TO_TOP" }));
    await leave();
    expect(left).toHaveBeenCalledExactlyOnceWith({ type: "POP_TO_TOP" });
    view.rerender(<Screen isDirty={false} navigation={navigation} />);
    expect(navigation.setOptions).toHaveBeenLastCalledWith({
      gestureEnabled: true,
    });
  });

  it("asks again after the next edit", async () => {
    const { navigation, remove, left } = createNavigation();
    const view = renderApp(<Screen isDirty navigation={navigation} />);
    act(() => guard.allowLeave());
    view.rerender(<Screen isDirty={false} navigation={navigation} />);
    view.rerender(<Screen isDirty navigation={navigation} />);
    act(() => remove());
    expect(left).not.toHaveBeenCalled();
    await stay();
  });

  it("goes back through the router on Android, or closes the app at its root", async () => {
    let back: () => unknown = () => false;
    vi.spyOn(BackHandler, "addEventListener").mockImplementation(
      (_name, listener) => {
        back = () => listener({ type: "hardwareBackPress", timeStamp: 0 });
        return { remove: () => undefined };
      },
    );
    const exitApp = vi.spyOn(BackHandler, "exitApp").mockReturnValue(undefined);
    const { navigation, left } = createNavigation();
    const view = (options: Partial<GuardedNavigation>) => (
      <Screen isDirty navigation={{ ...navigation, ...options }} />
    );
    const { rerender } = renderApp(null);
    // The dialog draws with the web build, so only the hook meets Android.
    const show = (options: Partial<GuardedNavigation>) => {
      Platform.OS = "android";
      rerender(<Screen isDirty={false} navigation={navigation} />);
      rerender(view(options));
      Platform.OS = "web";
      rerender(view(options));
    };
    show({ isFocused: () => false });
    expect(back()).toBe(false);
    show({});
    act(() => void back());
    await leave();
    expect(left).toHaveBeenCalledOnce();
    show({ canGoBack: () => false });
    act(() => void back());
    await leave();
    expect(exitApp).toHaveBeenCalledOnce();
    vi.restoreAllMocks();
  });

  it("works through usePreventRemove, for routers without beforeRemove", async () => {
    const stop = vi.fn();
    const repeat = vi.fn();
    const hook = vi.fn<PreventRemoveHook>(() => stop);
    const { navigation } = createNavigation();
    const addListener = vi.spyOn(navigation, "addListener");
    renderApp(
      <Screen isDirty navigation={navigation} usePreventRemove={hook} />,
    );
    expect(addListener).not.toHaveBeenCalled();
    expect(hook.mock.lastCall?.[0]).toBe(true);
    act(() =>
      hook.mock.lastCall?.[1]({ data: { action: { type: "POP" } }, repeat }),
    );
    expect(repeat).not.toHaveBeenCalled();
    await leave();
    expect(repeat).toHaveBeenCalledOnce();
    expect(stop).toHaveBeenCalled();
    expect(hook.mock.lastCall?.[0]).toBe(false);
  });
});

it.each(["ios", "android", "web"] as const)(
  "listens for nothing on %s without a window",
  (os) => {
    vi.spyOn(BackHandler, "addEventListener").mockReturnValue({
      remove: () => undefined,
    });
    // Effects run in order, so the globals are gone only for the hooks' own.
    const Globals = ({ present }: { present: boolean }) => {
      useEffect(() => {
        if (present) restoreGlobals();
        else removeGlobals("window", "document", ...hermesMissing);
      });
      return null;
    };
    const attempts = vi.fn();
    const Hooks = ({ isDirty }: { isDirty: boolean }) => {
      useBrowserBack(isDirty, attempts);
      useEffect(() => {
        expect(typeof window).toBe("undefined");
      });
      return null;
    };
    Platform.OS = os;
    const tree = (isDirty: boolean) => (
      <>
        <Globals present={false} />
        <Hooks isDirty={isDirty} />
        <Globals present />
      </>
    );
    const view = render(tree(true));
    view.rerender(tree(false));
    view.rerender(null);
    expect(attempts).not.toHaveBeenCalled();
    vi.restoreAllMocks();
  },
);

beforeEach(() => {
  Reflect.deleteProperty(window, "navigation");
});
