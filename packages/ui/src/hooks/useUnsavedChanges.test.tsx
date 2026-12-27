// @vitest-environment happy-dom
import { act, useEffect } from "react";
import { BackHandler, Platform } from "react-native";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { Dialog, UIProvider } from "../index";
import {
  hermesMissing,
  removeGlobals,
  restoreGlobals,
} from "../testing/globals";
import { render, renderHook } from "../testing/render";
import {
  useUnsavedChanges,
  type UnsavedChanges,
  type UseUnsavedChangesOptions,
} from "./useUnsavedChanges";

type Props = { isDirty: boolean; options?: UseUnsavedChangesOptions };
const start = (isDirty: boolean, options?: UseUnsavedChangesOptions) =>
  renderHook<Props, UnsavedChanges>(
    (props) => useUnsavedChanges(props.isDirty, props.options),
    { isDirty, options },
  );
const unload = () => {
  const event = new Event("beforeunload", { cancelable: true });
  window.dispatchEvent(event);
  return event.defaultPrevented;
};

type BackListener = Parameters<typeof BackHandler.addEventListener>[1];
const backListeners: BackListener[] = [];
const backEvent: Parameters<BackListener>[0] = {
  type: "hardwareBackPress",
  timeStamp: 0,
};
const pressBack = () => {
  let handled = false;
  act(() => {
    // Android asks the newest listener first.
    handled = backListeners
      .toReversed()
      .some((listener) => listener(backEvent) === true);
  });
  return handled;
};
beforeEach(() => {
  backListeners.length = 0;
  vi.spyOn(BackHandler, "addEventListener").mockImplementation(
    (_name, listener) => {
      backListeners.push(listener);
      return {
        remove: () => {
          backListeners.splice(backListeners.indexOf(listener), 1);
        },
      };
    },
  );
  vi.spyOn(BackHandler, "exitApp").mockReturnValue(undefined);
});

describe("useUnsavedChanges in a browser", () => {
  it("asks before the tab closes, only while something is unsaved", () => {
    const hook = start(false);
    expect(unload()).toBe(false);
    hook.rerender({ isDirty: true });
    expect(unload()).toBe(true);
    hook.rerender({ isDirty: false });
    expect(unload()).toBe(false);
    expect(backListeners).toHaveLength(0);
  });

  it("asks once however often it is called, and takes the answer", async () => {
    const hook = start(true);
    let answers: Promise<boolean[]> = Promise.resolve([]);
    act(() => {
      answers = Promise.all([
        hook.current.confirmLeave(),
        hook.current.confirmLeave(),
      ]);
    });
    expect(hook.current.isConfirming).toBe(true);
    act(() => hook.current.stay());
    expect(await answers).toEqual([false, false]);
    expect(unload()).toBe(true);
    let answer: Promise<boolean> = Promise.resolve(false);
    act(() => {
      answer = hook.current.confirmLeave();
    });
    await act(async () => {
      hook.current.leave();
      expect(await answer).toBe(true);
    });
    // The person already said yes.
    expect(unload()).toBe(false);
  });

  it("goes ahead without asking when nothing is unsaved", async () => {
    const confirm = vi.fn(() => false);
    const hook = start(false, { confirm });
    expect(await hook.current.confirmLeave()).toBe(true);
    expect(confirm).not.toHaveBeenCalled();
  });

  it("stays when your own question breaks", async () => {
    const hook = start(true, {
      confirm: () => {
        throw new Error("No dialog");
      },
    });
    expect(await hook.current.confirmLeave()).toBe(false);
  });

  it("asks again for an edit after a save", () => {
    const hook = start(true);
    act(() => hook.current.allowLeave());
    expect(unload()).toBe(false);
    hook.rerender({ isDirty: false });
    hook.rerender({ isDirty: true });
    expect(unload()).toBe(true);
  });
});

describe("useUnsavedChanges on Android", () => {
  beforeEach(() => {
    Platform.OS = "android";
  });

  it("asks on the back button, then leaves in your way", async () => {
    const onLeave = vi.fn();
    const hook = start(true, { onLeave });
    expect(pressBack()).toBe(true);
    expect(hook.current.isConfirming).toBe(true);
    expect(onLeave).not.toHaveBeenCalled();
    await act(async () => hook.current.leave());
    expect(onLeave).toHaveBeenCalledOnce();
    expect(BackHandler.exitApp).not.toHaveBeenCalled();
  });

  it("closes the app when nothing else handles the button", async () => {
    const hook = start(true);
    pressBack();
    await act(async () => hook.current.leave());
    expect(BackHandler.exitApp).toHaveBeenCalledOnce();
  });

  it("leaves the button alone when clean, behind a screen or under a dialog", () => {
    const hook = start(false);
    expect(pressBack()).toBe(false);
    hook.rerender({ isDirty: true, options: { isActive: () => false } });
    expect(pressBack()).toBe(false);
    hook.rerender({ isDirty: true });
    // The tests run the web build, whose overlays need a page to draw in.
    Platform.OS = "web";
    render(
      <UIProvider>
        <Dialog visible onClose={() => undefined} title="On top" />
      </UIProvider>,
    );
    expect(pressBack()).toBe(false);
  });
});

/** Takes globals away for the effects between two of these, as React needs them. */
const Globals = ({ present }: { present: boolean }) => {
  useEffect(() => {
    if (present) restoreGlobals();
    else removeGlobals("window", "document", ...hermesMissing);
  });
  return null;
};

it.each(["ios", "android", "web"] as const)(
  "mounts, changes and unmounts on %s without a window",
  (os) => {
    Platform.OS = os;
    const seen: boolean[] = [];
    const Screen = ({ isDirty }: { isDirty: boolean }) => {
      seen.push(useUnsavedChanges(isDirty).isDirty);
      useEffect(() => {
        expect(typeof window).toBe("undefined");
      });
      return null;
    };
    const tree = (isDirty: boolean) => (
      <>
        <Globals present={false} />
        <Screen isDirty={isDirty} />
        <Globals present />
      </>
    );
    const view = render(tree(true));
    view.rerender(tree(false));
    view.rerender(tree(true));
    view.rerender(null);
    // React may render once more for a change, so only the order matters.
    const order = seen.filter((value, index) => value !== seen[index - 1]);
    expect(order).toEqual([true, false, true]);
    expect(backListeners).toHaveLength(0);
  },
);
