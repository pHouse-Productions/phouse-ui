// @vitest-environment happy-dom
import { act, StrictMode, useRef, type ReactNode } from "react";
import { View, type ViewInstance } from "react-native";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  BottomSheet,
  Collapsible,
  ConfirmDialog,
  Dialog,
  Drawer,
  Presence,
  Text,
  UIProvider,
  useToast,
  type ToastApi,
} from "../index";
import { Popover } from "../components/Popover";
import { render } from "../testing/render";

// React Native Web swaps in an Animated that jumps when it sees a test. These
// tests are about the way there, so they need the real one.
vi.hoisted(() => {
  process.env.NODE_ENV = "development";
});

const wait = (milliseconds: number) =>
  act(async () => {
    await vi.advanceTimersByTimeAsync(milliseconds);
  });
const find = (selector: string) =>
  document.querySelector<HTMLElement>(selector);

let warnings: unknown[][];
beforeEach(() => {
  vi.useFakeTimers();
  warnings = [];
  for (const method of ["error", "warn"] as const)
    vi.spyOn(console, method).mockImplementation((...args: unknown[]) => {
      warnings.push(args);
    });
  vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockReturnValue(120);
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  expect(warnings).toEqual([]);
});

/** Everything between an element and the page that fades or moves it. */
const readStyles = (element: HTMLElement | null) => {
  const opacities: string[] = [];
  const transforms: string[] = [];
  for (let node = element; node; node = node.parentElement) {
    if (node.style.opacity) opacities.push(node.style.opacity);
    if (node.style.transform) transforms.push(node.style.transform);
  }
  return { opacities, transforms };
};
const expectInPlace = (element: HTMLElement | null) => {
  expect(element).not.toBeNull();
  const { opacities, transforms } = readStyles(element);
  expect(opacities.filter((opacity) => opacity !== "1")).toEqual([]);
  // Only `translate(0)` and `scale(1)` leave it where it belongs.
  expect(
    transforms
      .join(" ")
      .replaceAll(/translate[XY]\(0(px)?\)|scale\(1\)/g, "")
      .trim(),
  ).toBe("");
};

const AnchoredPopover = ({ visible }: { visible: boolean }) => {
  const anchor = useRef<ViewInstance>(null);
  return (
    <>
      <View
        ref={(node) => {
          // The test page has no layout, so the anchor says where it is.
          if (node)
            Object.assign(node, {
              measureInWindow: (
                answer: (x: number, y: number, w: number, h: number) => void,
              ) => answer(20, 20, 200, 40),
            });
          anchor.current = node;
        }}
      />
      <Popover
        visible={visible}
        onClose={() => {}}
        name="Crew"
        anchor={anchor}
        slot={(base) => base}
      >
        <Text>Six people</Text>
      </Popover>
    </>
  );
};

const onClose = () => {};
const panel = '[role$="dialog"]';
const cases: {
  name: string;
  selector: string;
  hasBackdrop?: boolean;
  show: (visible: boolean) => ReactNode;
}[] = [
  {
    name: "Dialog",
    selector: panel,
    hasBackdrop: true,
    show: (visible) => (
      <Dialog visible={visible} onClose={onClose} title="Edit crew">
        <Text>Six people</Text>
      </Dialog>
    ),
  },
  {
    name: "ConfirmDialog",
    selector: panel,
    hasBackdrop: true,
    show: (visible) => (
      <ConfirmDialog
        visible={visible}
        onClose={onClose}
        onConfirm={() => {}}
        title="Remove the passkey?"
      />
    ),
  },
  {
    name: "Drawer",
    selector: '[data-testid="side-drawer"]',
    hasBackdrop: true,
    show: (visible) => (
      <Drawer visible={visible} onClose={onClose} title="Crew">
        <Text>Six people</Text>
      </Drawer>
    ),
  },
  {
    name: "BottomSheet",
    selector: '[data-testid="bottom-sheet"]',
    hasBackdrop: true,
    show: (visible) => (
      <BottomSheet visible={visible} onClose={onClose} title="Crew">
        <Text>Six people</Text>
      </BottomSheet>
    ),
  },
  {
    name: "Popover",
    selector: panel,
    show: (visible) => <AnchoredPopover visible={visible} />,
  },
  {
    name: "Presence",
    selector: '[data-testid="note"]',
    show: (visible) => (
      <Presence
        visible={visible}
        from={{ opacity: 0, scale: 0.9, translateY: 8 }}
        testID="note"
      >
        <Text>Gate closed</Text>
      </Presence>
    ),
  },
  {
    name: "Presence with a spring",
    selector: '[data-testid="note"]',
    show: (visible) => (
      <Presence visible={visible} spring testID="note">
        <Text>Gate closed</Text>
      </Presence>
    ),
  },
  {
    name: "Collapsible that unmounts",
    selector: '[data-testid="box"] > *',
    show: (visible) => (
      <Collapsible open={visible} unmountOnCollapse slide testID="box">
        <Text>Details</Text>
      </Collapsible>
    ),
  },
];

describe.each([
  { mode: "Strict Mode", isStrict: true },
  { mode: "normal mode", isStrict: false },
])("in $mode", ({ isStrict }) => {
  const wrap = (node: ReactNode) => {
    const app = <UIProvider reducedMotion={false}>{node}</UIProvider>;
    return isStrict ? <StrictMode>{app}</StrictMode> : app;
  };
  const settle = () => wait(1500);

  describe.each(cases)("$name", ({ selector, hasBackdrop, show }) => {
    const element = () => find(selector);
    const backdrop = () =>
      find('[data-testid="overlay-backdrop"]')?.parentElement ?? null;
    const expectOpen = () => {
      expectInPlace(element());
      if (hasBackdrop) expect(backdrop()?.style.opacity).toBe("1");
    };

    it("opens all the way, closes, and opens again", async () => {
      const { rerender } = render(wrap(show(false)));
      await settle();
      expect(element()).toBeNull();
      for (let round = 0; round < 2; round += 1) {
        rerender(wrap(show(true)));
        await settle();
        expectOpen();
        rerender(wrap(show(false)));
        // Its exit is a movement too, so it does not go at once.
        expect(element()).not.toBeNull();
        await settle();
        expect(element()).toBeNull();
      }
    });

    it("is in place when it is open from the first render", async () => {
      render(wrap(show(true)));
      await settle();
      expectOpen();
    });

    it("turns around on the way out", async () => {
      const { rerender } = render(wrap(show(false)));
      rerender(wrap(show(true)));
      await wait(60);
      rerender(wrap(show(false)));
      await wait(30);
      rerender(wrap(show(true)));
      await settle();
      expectOpen();
    });
  });

  it("opens and closes a Collapsible that stays mounted", async () => {
    const show = (open: boolean) =>
      wrap(
        <Collapsible open={open} testID="box">
          <Text>Details</Text>
        </Collapsible>,
      );
    const box = () => find('[data-testid="box"]');
    const { rerender } = render(show(false));
    rerender(show(true));
    await settle();
    expectInPlace(box());
    expect(box()?.style.height).toBe("");
    rerender(show(false));
    await settle();
    expect(box()?.style.height).toBe("0px");
    expect(box()?.hasAttribute("inert")).toBe(true);
  });

  it("shows a toast, then takes it away", async () => {
    let api: ToastApi | undefined;
    const Grab = () => {
      const toast = useToast();
      return (
        <View
          ref={() => {
            api = toast;
          }}
        />
      );
    };
    render(wrap(<Grab />));
    const toast = () => find('[data-testid="toast-success"]');
    act(() => {
      api?.show({ title: "Saved", tone: "success", duration: 3000 });
    });
    await settle();
    expectInPlace(toast());
    await wait(3000);
    await settle();
    expect(toast()).toBeNull();
  });
});
