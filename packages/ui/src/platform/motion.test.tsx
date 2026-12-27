// @vitest-environment happy-dom
import { act, useState } from "react";
import { AccessibilityInfo, Animated, Platform } from "react-native";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  createTheme,
  defaultMotion,
  Presence,
  Skeleton,
  Switch,
  Text,
  ThemeProvider,
  toCssEasing,
  UIProvider,
  useReducedMotion,
  useTheme,
  type Theme,
} from "../index";
import { press, render } from "../testing/render";
import { resolveTheme, themePresets } from "../tokens/presets";
import { mergeEntries } from "./useLeavingItems";

// React Native Web swaps in an Animated that jumps when it sees a test. These
// tests are about the way there, so they need the real one.
vi.hoisted(() => {
  process.env.NODE_ENV = "development";
});

const byTestId = (id: string) =>
  document.querySelector<HTMLElement>(`[data-testid="${id}"]`);
const wait = (milliseconds: number) =>
  act(async () => {
    await vi.advanceTimersByTimeAsync(milliseconds);
  });

/** A browser setting that can change while the page is open. */
const mockMotionQuery = (matches: boolean) => {
  const listeners = new Set<() => void>();
  const query = {
    matches,
    addEventListener: vi.fn((_: string, listener: () => void) =>
      listeners.add(listener),
    ),
    removeEventListener: vi.fn((_: string, listener: () => void) =>
      listeners.delete(listener),
    ),
  };
  vi.stubGlobal(
    "matchMedia",
    vi.fn(() => query),
  );
  return {
    listeners,
    change: (next: boolean) =>
      act(() => {
        query.matches = next;
        listeners.forEach((listener) => listener());
      }),
  };
};

const Reading = () => (
  <span data-testid="reading">{useReducedMotion() ? "still" : "moving"}</span>
);
const reading = () => byTestId("reading")?.textContent;

let warnings: unknown[][];
beforeEach(() => {
  vi.useFakeTimers();
  warnings = [];
  for (const method of ["error", "warn"] as const)
    vi.spyOn(console, method).mockImplementation((...args: unknown[]) => {
      warnings.push(args);
    });
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  expect(warnings).toEqual([]);
});

describe("motion tokens", () => {
  it("gives every preset, and a theme made before motion, the same default", () => {
    for (const theme of Object.values(themePresets))
      expect(resolveTheme(theme).motion).toEqual(defaultMotion);
    const { motion, ...older } = createTheme("midnight", {});
    const old: Theme = older;
    expect(motion).toEqual(defaultMotion);
    expect(resolveTheme(old).motion).toEqual(defaultMotion);
  });

  it("changes one value and keeps the rest", () => {
    const { motion } = createTheme("midnight", {
      motion: { duration: { normal: 400 }, scale: { press: 0.9 } },
    });
    expect(motion.duration).toEqual({ ...defaultMotion.duration, normal: 400 });
    expect(motion.scale).toEqual({ ...defaultMotion.scale, press: 0.9 });
    expect(motion.spring).toEqual(defaultMotion.spring);
  });

  it("builds on the motion of its base theme", () => {
    const slow = createTheme("midnight", {
      motion: { duration: { slow: 900 } },
    });
    const next = createTheme(slow, { motion: { distance: { toast: 40 } } });
    expect(next.motion.duration.slow).toBe(900);
    expect(next.motion.distance).toEqual({ slide: 8, toast: 40 });
  });

  it("reaches components through useTheme", () => {
    const Show = () => (
      <Text testID="reading">{useTheme().motion.duration.normal}</Text>
    );
    const theme = createTheme("midnight", {
      motion: { duration: { normal: 333 } },
    });
    render(
      <UIProvider preset={theme}>
        <Show />
      </UIProvider>,
    );
    expect(reading()).toBe("333");
  });

  it("writes a curve as CSS", () => {
    expect(toCssEasing([0.2, 0, 0, 1])).toBe("cubic-bezier(0.2, 0, 0, 1)");
  });
});

describe("useReducedMotion on the web", () => {
  it("follows the browser and stops listening", () => {
    const setting = mockMotionQuery(true);
    const { rerender } = render(<Reading />);
    expect(reading()).toBe("still");
    setting.change(false);
    expect(reading()).toBe("moving");
    expect(setting.listeners.size).toBe(1);
    rerender(null);
    expect(setting.listeners.size).toBe(0);
  });

  it("lets the provider decide, also for one inside it", () => {
    mockMotionQuery(true);
    const { rerender } = render(
      <UIProvider reducedMotion={false}>
        <Reading />
      </UIProvider>,
    );
    expect(reading()).toBe("moving");
    rerender(
      <UIProvider reducedMotion>
        <ThemeProvider preset="midnight">
          <Reading />
        </ThemeProvider>
      </UIProvider>,
    );
    expect(reading()).toBe("still");
  });

  it("moves as usual where the browser cannot say", () => {
    vi.stubGlobal("matchMedia", undefined);
    render(<Reading />);
    expect(reading()).toBe("moving");
  });
});

describe("useReducedMotion on a phone", () => {
  const { OS } = Platform;
  afterEach(() => {
    Platform.OS = OS;
  });
  const mockDevice = (answer: Promise<boolean>) => {
    Platform.OS = "ios";
    const remove = vi.fn();
    let change: (value: boolean) => void = () => {};
    vi.spyOn(AccessibilityInfo, "isReduceMotionEnabled").mockReturnValue(
      answer,
    );
    vi.spyOn(AccessibilityInfo, "addEventListener").mockImplementation(
      (...args: unknown[]) => {
        const [name, listener] = args;
        expect(name).toBe("reduceMotionChanged");
        if (typeof listener === "function") change = (value) => listener(value);
        return { remove } as unknown as ReturnType<
          typeof AccessibilityInfo.addEventListener
        >;
      },
    );
    return { remove, change: (value: boolean) => act(() => change(value)) };
  };

  it("asks the device, follows it and unsubscribes", async () => {
    // Hermes has none of these. Naming one without a guard would throw.
    for (const name of ["matchMedia", "HTMLElement"])
      vi.stubGlobal(name, undefined);
    const device = mockDevice(Promise.resolve(true));
    const { rerender } = render(<Reading />);
    expect(reading()).toBe("moving");
    await wait(0);
    expect(reading()).toBe("still");
    device.change(false);
    expect(reading()).toBe("moving");
    rerender(null);
    expect(device.remove).toHaveBeenCalledOnce();
  });

  it("moves as usual when the device does not answer", async () => {
    mockDevice(Promise.reject(new Error("Not available")));
    render(<Reading />);
    await wait(0);
    expect(reading()).toBe("moving");
  });
});

describe("Presence", () => {
  const show = (visible: boolean, onExited?: () => void) => (
    <UIProvider reducedMotion={false}>
      <Presence visible={visible} onExited={onExited} testID="note">
        {visible && <Text>Gate closed</Text>}
      </Presence>
    </UIProvider>
  );
  const opacity = () => Number(byTestId("note")?.style.opacity);

  it("enters, stays through its exit, then leaves", async () => {
    const onExited = vi.fn();
    const { rerender } = render(show(true, onExited));
    expect(opacity()).toBe(0);
    await wait(300);
    expect(opacity()).toBe(1);
    rerender(show(false, onExited));
    // The owner dropped the words already, but they fade out with the box.
    expect(byTestId("note")?.textContent).toBe("Gate closed");
    expect(byTestId("note")?.getAttribute("aria-hidden")).toBe("true");
    expect(onExited).not.toHaveBeenCalled();
    await wait(250);
    expect(byTestId("note")).toBeNull();
    expect(onExited).toHaveBeenCalledOnce();
  });

  it("turns around when it opens again on the way out", async () => {
    const onExited = vi.fn();
    const { rerender } = render(show(true, onExited));
    await wait(300);
    const before = byTestId("note");
    rerender(show(false, onExited));
    await wait(40);
    rerender(show(true, onExited));
    await wait(300);
    expect(byTestId("note")).toBe(before);
    expect(opacity()).toBe(1);
    expect(before?.getAttribute("aria-hidden")).toBeNull();
    expect(onExited).not.toHaveBeenCalled();
  });

  it("stops when it is unmounted halfway", async () => {
    const { rerender } = render(show(true));
    await wait(30);
    rerender(null);
    await wait(250);
    expect(byTestId("note")).toBeNull();
  });

  it("is in place at once with reduced motion", () => {
    const at = (visible: boolean) => (
      <UIProvider reducedMotion>
        <Presence visible={visible} testID="note">
          <Text>Gate closed</Text>
        </Presence>
      </UIProvider>
    );
    const { rerender } = render(at(true));
    expect(opacity()).toBe(1);
    rerender(at(false));
    expect(byTestId("note")).toBeNull();
  });

  it("hands its progress to a function", () => {
    const seen = vi.fn(() => null);
    render(
      <UIProvider>
        <Presence visible>{seen}</Presence>
      </UIProvider>,
    );
    expect(seen).toHaveBeenCalledWith(expect.any(Animated.Value));
  });
});

describe("with reduced motion", () => {
  it("does not pulse or spring", () => {
    const loop = vi.spyOn(Animated, "loop");
    const spring = vi.spyOn(Animated, "spring");
    const Demo = () => {
      const [on, setOn] = useState(false);
      return (
        <Switch label="Alerts" value={on} onValueChange={setOn} testID="s" />
      );
    };
    render(
      <UIProvider reducedMotion>
        <Skeleton aria-label="Loading" />
        <Demo />
      </UIProvider>,
    );
    press(byTestId("s"));
    expect(byTestId("s")?.getAttribute("aria-checked")).toBe("true");
    expect(loop).not.toHaveBeenCalled();
    expect(spring).not.toHaveBeenCalled();
  });
});

describe("mergeEntries", () => {
  it("keeps a removed item in its place until it is gone", () => {
    const [a, b, c, d] = ["a", "b", "c", "d"].map((id) => ({ id }));
    const start = mergeEntries([], [a!, b!, c!]);
    const next = mergeEntries(start, [a!, c!, d!]);
    expect(next.map(({ item, isLeaving }) => [item.id, isLeaving])).toEqual([
      ["a", false],
      ["b", true],
      ["c", false],
      ["d", false],
    ]);
    expect(next.at(-1)?.isNew).toBe(true);
    // It comes back before it left.
    expect(
      mergeEntries(next, [a!, b!, c!, d!]).every((entry) => !entry.isLeaving),
    ).toBe(true);
  });
});
