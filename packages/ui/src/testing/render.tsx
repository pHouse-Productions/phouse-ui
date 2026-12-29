import { act, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { afterEach } from "vitest";

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

// The DOM has no layout here, so give React Native Web a desktop window.
for (const [name, value] of [
  ["clientWidth", 1280],
  ["clientHeight", 900],
] as const)
  Object.defineProperty(document.documentElement, name, {
    value,
    configurable: true,
  });

/** Resizes the window React Native Web reports. Resets after each test. */
export const setWindowWidth = (width: number) => {
  Object.defineProperty(document.documentElement, "clientWidth", {
    value: width,
    configurable: true,
  });
  act(() => {
    window.dispatchEvent(new Event("resize"));
  });
};

/** Tells a view with `onLayout` how wide it is. The DOM has no layout here. */
export const reportWidth = (target: HTMLElement, width: number) => {
  const handler: unknown = Reflect.get(target, "__reactLayoutHandler");
  if (typeof handler !== "function") throw new Error("Nothing is measured.");
  act(() => handler({ nativeEvent: { layout: { width, height: 36 } } }));
};

/** Types into a field the way React listens for it. */
export const type = (target: Element | null | undefined, text: string) =>
  act(() => {
    if (
      !(target instanceof HTMLInputElement) &&
      !(target instanceof HTMLTextAreaElement)
    )
      throw new Error("Not a text field");
    const prototype = Object.getPrototypeOf(target);
    Object.getOwnPropertyDescriptor(prototype, "value")?.set?.call(
      target,
      text,
    );
    target.dispatchEvent(new Event("input", { bubbles: true }));
  });

const cleanups: (() => void)[] = [];
afterEach(() => {
  for (const cleanup of cleanups.splice(0)) cleanup();
  setWindowWidth(1280);
});

/** Mounts a node in the page until the test ends. */
export const render = (node: ReactNode) => {
  const container = document.body.appendChild(document.createElement("div"));
  const root = createRoot(container);
  act(() => root.render(node));
  cleanups.push(() => {
    act(() => root.unmount());
    container.remove();
  });
  return {
    container,
    rerender: (next: ReactNode) => act(() => root.render(next)),
  };
};

/** Runs a hook and keeps `current` at its latest result. */
export const renderHook = <Props, Result>(
  useHook: (props: Props) => Result,
  initialProps: Props,
) => {
  const results: Result[] = [];
  const Probe = ({ hookProps }: { hookProps: Props }) => {
    results.push(useHook(hookProps));
    return null;
  };
  const { rerender } = render(<Probe hookProps={initialProps} />);
  return {
    get current(): Result {
      const latest = results.at(-1);
      if (latest === undefined) throw new Error("The hook did not run.");
      return latest;
    },
    rerender: (props: Props) => rerender(<Probe hookProps={props} />),
  };
};

const sendKey =
  (type: "keydown" | "keyup") =>
  (
    key: string,
    target: Element = document.body,
    init: KeyboardEventInit = {},
  ) =>
    act(() => {
      target.dispatchEvent(
        new KeyboardEvent(type, {
          key,
          bubbles: true,
          cancelable: true,
          ...init,
        }),
      );
    });
export const pressKey = sendKey("keydown");
export const releaseKey = sendKey("keyup");

/** Moves the focus. Components update when it arrives, so React must know. */
export const focus = (target: HTMLElement) => act(() => target.focus());

export const press = (target: Element | null | undefined) =>
  act(() => {
    target?.dispatchEvent(
      new MouseEvent("click", { bubbles: true, cancelable: true }),
    );
  });
