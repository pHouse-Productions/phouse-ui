// @vitest-environment happy-dom
import { act, Activity, useState, type ReactNode } from "react";
import { Animated, Platform } from "react-native";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  Accordion,
  AccordionItem,
  AppShell,
  Collapsible,
  createTheme,
  HitlActionCard,
  Tabs,
  Text,
  UIProvider,
  type CollapsibleProps,
  type SideMenuSection,
} from "../index";
import { press, render } from "../testing/render";
import { HeightTransition } from "./HeightTransition";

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
const settle = () => wait(320);

let warnings: unknown[][];
let contentHeight = 120;
beforeEach(() => {
  vi.useFakeTimers();
  warnings = [];
  contentHeight = 120;
  for (const method of ["error", "warn"] as const)
    vi.spyOn(console, method).mockImplementation((...args: unknown[]) => {
      warnings.push(args);
    });
  // The test page has no layout, so the content says how tall it is.
  vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockImplementation(
    () => contentHeight,
  );
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  expect(warnings).toEqual([]);
});

const box = () => byTestId("box");
const height = () => Number.parseFloat(box()?.style.height ?? "");
const contentOpacity = () => {
  const content = box()?.firstElementChild;
  return content instanceof HTMLElement ? content.style.opacity : null;
};
const expectOpen = () => {
  expect(box()?.style.height).toBe("");
  expect(contentOpacity()).toBe("");
  expect(box()?.hasAttribute("inert")).toBe(false);
  expect(box()?.getAttribute("aria-hidden")).toBeNull();
};
const expectClosed = () => {
  expect(height()).toBe(0);
  expect(box()?.hasAttribute("inert")).toBe(true);
  expect(box()?.getAttribute("aria-hidden")).toBe("true");
  expect(getComputedStyle(box()!).pointerEvents).toBe("none");
};

describe("Collapsible", () => {
  const show = (
    open: boolean,
    props: Partial<CollapsibleProps> = {},
    reducedMotion = false,
  ) => (
    <UIProvider reducedMotion={reducedMotion}>
      <Collapsible open={open} testID="box" {...props}>
        {props.children ?? <Text>Details</Text>}
      </Collapsible>
    </UIProvider>
  );

  it("starts settled, open or closed", () => {
    const { rerender } = render(show(true));
    expectOpen();
    rerender(null);
    rerender(show(false));
    expectClosed();
  });

  it("grows to its content, then lets go of the height", async () => {
    const onSettled = vi.fn();
    const { rerender } = render(show(false, { onSettled }));
    rerender(show(true, { onSettled }));
    // It can be reached at once, while it still opens.
    expect(box()?.hasAttribute("inert")).toBe(false);
    await wait(50);
    expect(height()).toBeGreaterThan(0);
    expect(height()).toBeLessThanOrEqual(120);
    expect(onSettled).not.toHaveBeenCalled();
    await settle();
    expectOpen();
    expect(onSettled.mock.calls).toEqual([[true]]);
  });

  it("closes from the height its content has by then", async () => {
    const { rerender } = render(show(true));
    contentHeight = 500;
    rerender(show(false));
    expect(height()).toBe(500);
    expect(box()?.hasAttribute("inert")).toBe(true);
    await settle();
    expectClosed();
  });

  it("turns around on the way without a jump", async () => {
    const onSettled = vi.fn();
    const { rerender } = render(show(false, { onSettled }));
    rerender(show(true, { onSettled }));
    await wait(60);
    const before = height();
    rerender(show(false, { onSettled }));
    expect(Math.abs(height() - before)).toBeLessThan(20);
    await settle();
    expectClosed();
    expect(onSettled.mock.calls).toEqual([[false]]);
  });

  it("ends in the right place after many quick turns", async () => {
    const { rerender } = render(show(true));
    for (const open of [false, true, false, true, false, true]) {
      rerender(show(open));
      await wait(10);
    }
    await settle();
    expectOpen();
    for (const open of [false, true, false]) rerender(show(open));
    await settle();
    expectClosed();
  });

  it("keeps content that goes away until it is closed", async () => {
    const { rerender } = render(
      show(true, { children: <Text>Too long</Text>, unmountOnCollapse: true }),
    );
    rerender(
      <UIProvider reducedMotion={false}>
        <Collapsible open={false} testID="box" unmountOnCollapse>
          {null}
        </Collapsible>
      </UIProvider>,
    );
    expect(box()?.textContent).toBe("Too long");
    await settle();
    expect(box()).toBeNull();
  });

  it("closes the parent's gap with it", async () => {
    const { rerender } = render(show(false, { gap: 12 }));
    expect(box()?.style.marginTop).toBe("-12px");
    rerender(show(true, { gap: 12 }));
    await settle();
    expect(box()?.style.marginTop).toBe("");
  });

  it("goes straight to the end with reduced motion", () => {
    const { rerender } = render(show(false, {}, true));
    rerender(show(true, {}, true));
    expectOpen();
    rerender(show(false, {}, true));
    expectClosed();
  });

  it("stops when it is unmounted halfway", async () => {
    const { rerender } = render(show(false));
    rerender(show(true));
    await wait(20);
    rerender(null);
    await settle();
    expect(box()).toBeNull();
  });

  it("opens on a phone, which has no browser and may report no size", async () => {
    const { OS } = Platform;
    try {
      const { rerender } = render(show(false));
      Platform.OS = "ios";
      vi.stubGlobal("HTMLElement", undefined);
      vi.stubGlobal("matchMedia", undefined);
      rerender(show(true));
      await wait(500);
      expect(box()?.style.height).toBe("");
    } finally {
      vi.unstubAllGlobals();
      Platform.OS = OS;
    }
  });
});

describe("Accordion", () => {
  const items = (
    <>
      <AccordionItem value="a" title="Crew" testID="a">
        <Text>Six people</Text>
      </AccordionItem>
      <AccordionItem value="b" title="Delivery" testID="b">
        <Text>East gate</Text>
      </AccordionItem>
      <AccordionItem value="c" title="Archive" disabled testID="c">
        <Text>Nothing</Text>
      </AccordionItem>
    </>
  );
  const mount = (node: ReactNode) =>
    render(<UIProvider reducedMotion>{node}</UIProvider>);
  const open = () =>
    ["a", "b", "c"].filter(
      (id) => byTestId(id)?.getAttribute("aria-expanded") === "true",
    );

  it("keeps one item open, and a second press closes it", () => {
    mount(<Accordion defaultValue={["a"]}>{items}</Accordion>);
    expect(open()).toEqual(["a"]);
    press(byTestId("b"));
    expect(open()).toEqual(["b"]);
    expect(byTestId("a-content")?.hasAttribute("inert")).toBe(true);
    press(byTestId("b"));
    expect(open()).toEqual([]);
  });

  it("keeps several open with multiple, and none that is disabled", () => {
    mount(<Accordion multiple>{items}</Accordion>);
    for (const id of ["a", "b", "c"]) press(byTestId(id));
    expect(open()).toEqual(["a", "b"]);
  });

  it("leaves the choice to its owner when controlled", () => {
    const onValueChange = vi.fn();
    mount(
      <Accordion value={["a"]} onValueChange={onValueChange}>
        {items}
      </Accordion>,
    );
    press(byTestId("b"));
    expect(onValueChange).toHaveBeenCalledWith(["b"]);
    expect(open()).toEqual(["a"]);
  });

  it("links each header to the part it opens", () => {
    mount(<Accordion>{items}</Accordion>);
    const id = byTestId("a")?.getAttribute("aria-controls");
    expect(id).toBeTruthy();
    expect(byTestId("a-content")?.id).toBe(id);
    expect(byTestId("a")?.closest('[role="heading"], h3')).not.toBeNull();
  });
});

describe("AppShell", () => {
  const sections: SideMenuSection[] = [
    { title: "Work", items: [{ id: "jobs", label: "Jobs" }] },
    {
      title: "Admin",
      collapsible: true,
      defaultOpen: false,
      items: [{ id: "users", label: "Users" }],
    },
  ];
  const Shell = ({ start }: { start?: string }) => {
    const [active, setActive] = useState(start);
    return (
      <AppShell
        sections={sections}
        activeId={active}
        collapsible
        actions={<Text onPress={() => setActive("users")}>Go</Text>}
      >
        {null}
      </AppShell>
    );
  };
  const isReachable = (id: string) =>
    byTestId(`side-menu-item-${id}`)?.closest("[inert]") === null;
  const section = () => byTestId("side-menu-section-Admin");

  it("opens and closes a group of items", () => {
    render(
      <UIProvider reducedMotion>
        <Shell />
      </UIProvider>,
    );
    expect(isReachable("jobs")).toBe(true);
    expect(isReachable("users")).toBe(false);
    press(section());
    expect(section()?.getAttribute("aria-expanded")).toBe("true");
    expect(isReachable("users")).toBe(true);
  });

  it("opens the group of the place someone goes to", () => {
    render(
      <UIProvider reducedMotion>
        <Shell start="jobs" />
      </UIProvider>,
    );
    expect(isReachable("users")).toBe(false);
    press(
      [...document.querySelectorAll("div")].find(
        (node) => node.childElementCount === 0 && node.textContent === "Go",
      ),
    );
    expect(isReachable("users")).toBe(true);
  });

  it("glides to a rail that shows every item, and back", async () => {
    render(
      <UIProvider reducedMotion={false}>
        <Shell />
      </UIProvider>,
    );
    const width = () =>
      Number.parseFloat(byTestId("app-shell-sidebar")?.style.width ?? "");
    const wide = width();
    const button = byTestId("app-shell-collapse");
    press(button);
    expect(button?.getAttribute("aria-expanded")).toBe("false");
    // The labels are still fading.
    expect(byTestId("side-menu-item-jobs")?.textContent).toBe("Jobs");
    await settle();
    expect(width()).toBeLessThan(wide);
    expect(byTestId("side-menu-item-jobs")?.textContent).toBe("J");
    expect(section()).toBeNull();
    expect(isReachable("users")).toBe(true);
    // The same button, so it keeps the focus.
    expect(byTestId("app-shell-collapse")).toBe(button);
    press(button);
    await settle();
    expect(width()).toBe(wide);
    expect(isReachable("users")).toBe(false);
  });

  it("never pinches the rail with a curve that goes too far", async () => {
    const bouncy = createTheme("executiveLight", {
      motion: {
        duration: { normal: 200 },
        easing: { standard: [0.3, 1.8, 0.5, 1] },
      },
    });
    render(
      <UIProvider preset={bouncy} reducedMotion={false}>
        <Shell />
      </UIProvider>,
    );
    const widths: number[] = [];
    press(byTestId("app-shell-collapse"));
    for (let time = 0; time < 320; time += 16) {
      await wait(16);
      widths.push(
        Number.parseFloat(byTestId("app-shell-sidebar")?.style.width ?? ""),
      );
    }
    expect(widths.at(-1)).toBe(64);
    expect(Math.min(...widths)).toBe(64);
  });
});

describe("HeightTransition on a phone", () => {
  type Answer = (x: number, y: number, width: number, height: number) => void;
  const mount = () => {
    const show = (step: string) => (
      <UIProvider reducedMotion={false}>
        <HeightTransition step={step}>
          <Text testID="inside">{step}</Text>
        </HeightTransition>
      </UIProvider>
    );
    const view = render(show("a"));
    const content = byTestId("inside")?.parentElement;
    if (!content) throw new Error("Nothing to measure");
    // A phone measures later, on its own time.
    const answers: Answer[] = [];
    Object.assign(content, {
      measure: (answer: Answer) => answers.push(answer),
    });
    Platform.OS = "ios";
    const answer = (index: number, height: number) =>
      act(() => answers[index]?.(0, 0, 100, height));
    return {
      answer,
      answers,
      go: (step: string) => view.rerender(show(step)),
      leave: () => view.rerender(null),
      frame: () => content.parentElement?.style.height,
    };
  };
  const { OS } = Platform;
  afterEach(() => {
    Platform.OS = OS;
  });

  it("ignores a measure from a step that is over", async () => {
    const view = mount();
    view.go("b");
    view.answer(0, 100);
    view.go("c");
    view.go("d");
    expect(view.answers).toHaveLength(3);
    view.answer(1, 900);
    expect(view.frame()).toBe("");
    view.answer(2, 200);
    expect(view.frame()).toBe("100px");
    await wait(400);
    expect(view.frame()).toBe("");
  });

  it("starts nothing after it is gone", () => {
    const start = vi.spyOn(Animated, "timing");
    const view = mount();
    view.go("b");
    view.answer(0, 100);
    view.go("c");
    view.leave();
    view.answer(1, 300);
    expect(start).not.toHaveBeenCalled();
  });
});

describe("HeightTransition in a browser", () => {
  const show = (step: string, mode: "visible" | "hidden" = "visible") => (
    <UIProvider reducedMotion={false}>
      <Activity mode={mode}>
        <HeightTransition step={step}>
          <Text testID="inside">{step}</Text>
        </HeightTransition>
      </Activity>
    </UIProvider>
  );
  const frame = () =>
    byTestId("inside")?.parentElement?.parentElement?.style.height;
  /** Stops the clock on the way from 100 to 300. */
  const startMoving = async () => {
    contentHeight = 100;
    const view = render(show("a"));
    view.rerender(show("b"));
    contentHeight = 300;
    view.rerender(show("c"));
    await wait(60);
    const height = Number.parseFloat(frame() ?? "");
    expect(height).toBeGreaterThan(100);
    expect(height).toBeLessThan(300);
    return { ...view, height };
  };

  it("lets go of its height when React hides it halfway", async () => {
    const { rerender } = await startMoving();
    rerender(show("c", "hidden"));
    await settle();
    rerender(show("c"));
    expect(frame()).toBe("");
    // The next step moves as usual.
    contentHeight = 200;
    rerender(show("d"));
    expect(frame()).toBe("300px");
    await settle();
    expect(frame()).toBe("");
  });

  it("stops when it is unmounted halfway", async () => {
    const { rerender } = await startMoving();
    rerender(null);
    expect(vi.getTimerCount()).toBe(0);
    await settle();
    expect(byTestId("inside")).toBeNull();
  });

  it("turns around from where it is", async () => {
    const { rerender, height } = await startMoving();
    contentHeight = 100;
    rerender(show("d"));
    expect(Number.parseFloat(frame() ?? "")).toBeCloseTo(height);
    await settle();
    expect(frame()).toBe("");
  });
});

describe("HitlActionCard details", () => {
  it("fold away after a decision and open again", async () => {
    render(
      <UIProvider reducedMotion>
        <HitlActionCard
          collapseDetails
          action={{
            id: "pay",
            title: "Pay the vendor",
            risk: "write",
            payload: [{ label: "Amount", value: "$40" }],
          }}
          onApprove={async () => {}}
        />
      </UIProvider>,
    );
    const details = () => byTestId("details-pay");
    expect(details()?.getAttribute("aria-expanded")).toBe("true");
    press(byTestId("approve-pay"));
    await wait(0);
    expect(byTestId("approve-pay")).toBeNull();
    expect(details()?.getAttribute("aria-expanded")).toBe("false");
    press(details());
    expect(details()?.getAttribute("aria-expanded")).toBe("true");
  });
});

describe("Tabs", () => {
  it("marks the selected tab itself while there is no layout", () => {
    render(
      <UIProvider>
        <Tabs
          aria-label="Record"
          items={[
            { value: "plan", label: "Plan" },
            { value: "files", label: "Files" },
          ]}
          value="plan"
          onValueChange={() => {}}
        />
      </UIProvider>,
    );
    expect(byTestId("tabs-indicator")).toBeNull();
    const [plan, files] = document.querySelectorAll('[role="tab"]');
    expect(getComputedStyle(plan!).borderBottomColor).not.toBe(
      getComputedStyle(files!).borderBottomColor,
    );
  });
});
