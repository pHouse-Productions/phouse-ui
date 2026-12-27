// @vitest-environment happy-dom
import { act, useEffect } from "react";
import { Animated } from "react-native";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Collapsible, Presence, Text, UIProvider } from "../index";
import { HeightTransition } from "../components/HeightTransition";
import { useSlidingIndicator } from "../components/useSlidingIndicator";
import { render } from "../testing/render";
import { runAnimation, useToggleValue } from "./useMotion";

// The real Animated, not the one React Native Web swaps in when it sees a test.
vi.hoisted(() => {
  process.env.NODE_ENV = "development";
});

/** One start and three restarts. */
const allStarts = 4;
/** Far past the limit. It ends an endless loop, which would freeze the test. */
const runaway = 50;

/** Animations that something else always stops, before or after `start` returns. */
const createInterrupted = (isLate = false) => {
  const starts = vi.fn();
  const create = (): Animated.CompositeAnimation => ({
    start: (callback) => {
      starts();
      const finished = starts.mock.calls.length >= runaway;
      if (isLate) void Promise.resolve().then(() => callback?.({ finished }));
      else callback?.({ finished });
    },
    stop: () => {},
    reset: () => {},
  });
  return { starts, create };
};
/** Lets every waiting microtask run, also those they add. */
const flush = () =>
  act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 0));
  });

afterEach(() => {
  vi.restoreAllMocks();
});

describe("runAnimation", () => {
  it.each([false, true])(
    "gives up when it is always interrupted (late: %s)",
    async (isLate) => {
      const { starts, create } = createInterrupted(isLate);
      const calls: string[] = [];
      runAnimation(
        create,
        () => calls.push("jump"),
        () => calls.push("end"),
      );
      await flush();
      expect(starts).toHaveBeenCalledTimes(allStarts);
      expect(calls).toEqual(["jump", "end"]);
      await flush();
      expect(starts).toHaveBeenCalledTimes(allStarts);
      expect(calls).toEqual(["jump", "end"]);
    },
  );

  it("does nothing more once its owner stops it", async () => {
    const { starts, create } = createInterrupted();
    const jump = vi.fn();
    const onEnd = vi.fn();
    runAnimation(create, jump, onEnd)();
    await flush();
    expect(starts).toHaveBeenCalledOnce();
    expect(jump).not.toHaveBeenCalled();
    expect(onEnd).not.toHaveBeenCalled();
  });

  it("does not jump when a restart reaches the end", async () => {
    const jump = vi.fn();
    const onEnd = vi.fn();
    let starts = 0;
    runAnimation(
      () => ({
        start: (callback) => {
          starts += 1;
          callback?.({ finished: starts === 2 });
        },
        stop: () => {},
        reset: () => {},
      }),
      jump,
      onEnd,
    );
    await flush();
    expect(starts).toBe(2);
    expect(jump).not.toHaveBeenCalled();
    expect(onEnd).toHaveBeenCalledOnce();
  });

  it("lets two owners of one value both come to an end", async () => {
    const value = new Animated.Value(0);
    const ends = vi.fn();
    const create = (toValue: number) => () =>
      Animated.timing(value, { toValue, duration: 20, useNativeDriver: false });
    for (const goal of [1, 2])
      runAnimation(create(goal), () => value.setValue(goal), ends);
    await vi.waitFor(() => expect(ends).toHaveBeenCalledTimes(2));
  });
});

describe("when every animation is interrupted", () => {
  const interruptAll = () => {
    const { starts, create } = createInterrupted();
    vi.spyOn(Animated, "timing").mockImplementation(create);
    vi.spyOn(Animated, "spring").mockImplementation(create);
    return starts;
  };
  const byTestId = (id: string) =>
    document.querySelector<HTMLElement>(`[data-testid="${id}"]`);
  /** Runs a hook that needs the theme. `latest` is its newest result. */
  const renderInApp = <Props, Result>(
    useHook: (props: Props) => Result,
    initial: Props,
  ) => {
    let latest: Result | undefined;
    const Probe = ({ hookProps }: { hookProps: Props }) => {
      const result = useHook(hookProps);
      useEffect(() => {
        latest = result;
      });
      return null;
    };
    const show = (props: Props) => (
      <UIProvider reducedMotion={false}>
        <Probe hookProps={props} />
      </UIProvider>
    );
    const { rerender } = render(show(initial));
    return {
      get current(): Result {
        if (latest === undefined) throw new Error("The hook did not run.");
        return latest;
      },
      rerender: (props: Props) => rerender(show(props)),
    };
  };
  const read = (value: Animated.Value) => {
    let current: number | undefined;
    value.stopAnimation((now) => {
      current = now;
    });
    return current;
  };

  it("still shows and removes a Presence", async () => {
    const starts = interruptAll();
    const onExited = vi.fn();
    const show = (visible: boolean) => (
      <UIProvider reducedMotion={false}>
        <Presence visible={visible} onExited={onExited} testID="note">
          <Text>Gate closed</Text>
        </Presence>
      </UIProvider>
    );
    const { rerender } = render(show(true));
    await flush();
    expect(starts).toHaveBeenCalledTimes(allStarts);
    expect(byTestId("note")?.style.opacity).toBe("1");
    rerender(show(false));
    await flush();
    expect(starts).toHaveBeenCalledTimes(allStarts * 2);
    expect(byTestId("note")).toBeNull();
    expect(onExited).toHaveBeenCalledOnce();
  });

  it("still opens and closes a Collapsible", async () => {
    interruptAll();
    const onSettled = vi.fn();
    const show = (open: boolean) => (
      <UIProvider reducedMotion={false}>
        <Collapsible open={open} onSettled={onSettled} testID="box">
          <Text>Details</Text>
        </Collapsible>
      </UIProvider>
    );
    const { rerender } = render(show(false));
    rerender(show(true));
    await flush();
    expect(byTestId("box")?.style.height).toBe("");
    rerender(show(false));
    await flush();
    expect(byTestId("box")?.style.height).toBe("0px");
    expect(onSettled.mock.calls).toEqual([[true], [false]]);
  });

  it("does not leave a HeightTransition at a fixed height", async () => {
    const starts = interruptAll();
    let contentHeight = 100;
    vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockImplementation(
      () => contentHeight,
    );
    const show = (step: string) => (
      <UIProvider reducedMotion={false}>
        <HeightTransition step={step}>
          <Text testID="inside">{step}</Text>
        </HeightTransition>
      </UIProvider>
    );
    const frame = () =>
      byTestId("inside")?.parentElement?.parentElement?.style.height;
    const { rerender } = render(show("a"));
    rerender(show("b"));
    contentHeight = 300;
    rerender(show("c"));
    expect(frame()).toBe("100px");
    await flush();
    expect(starts).toHaveBeenCalledTimes(allStarts);
    expect(frame()).toBe("");
  });

  it("puts a toggle value at its goal", async () => {
    interruptAll();
    const hook = renderInApp<boolean, Animated.Value>(
      (active) => useToggleValue(active),
      false,
    );
    for (const active of [true, false]) {
      hook.rerender(active);
      await flush();
      expect(read(hook.current)).toBe(active ? 1 : 0);
    }
  });

  it("puts a sliding indicator at the selected item", async () => {
    interruptAll();
    const hook = renderInApp<"a" | "b", ReturnType<typeof useSlidingIndicator>>(
      (value) => useSlidingIndicator(["a", "b"], value),
      "a",
    );
    act(() => {
      hook.current.onItemLayout("a", { x: 0, y: 0, width: 50, height: 30 });
      hook.current.onItemLayout("b", { x: 50, y: 0, width: 80, height: 30 });
    });
    hook.rerender("b");
    await flush();
    const frame = hook.current.frame;
    if (!frame) throw new Error("The indicator has no place.");
    expect(read(frame.width)).toBe(80);
    expect(JSON.stringify(frame.left)).toBe("50");
  });
});
