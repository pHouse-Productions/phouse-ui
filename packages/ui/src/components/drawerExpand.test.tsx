// @vitest-environment happy-dom
import { act, StrictMode, useState, type ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  BottomSheet,
  Dialog,
  Drawer,
  RecordDetailView,
  Text,
  UIProvider,
  type DrawerProps,
  type RecordDetailViewProps,
} from "../index";
import {
  getRole,
  getTestId,
  queryRole,
  queryTestId,
  wait,
} from "../testing/queries";
import { press, pressKey, render, setWindowWidth } from "../testing/render";

const expandName = "Expand to full screen";
const restoreName = "Restore drawer size";
const noop = () => undefined;
const isWide = () => {
  const panel = getTestId("side-drawer").parentElement?.parentElement;
  if (!panel) throw new Error("The drawer has no frame");
  return getComputedStyle(panel).width === "100%";
};
const app = (node: ReactNode) => (
  <StrictMode>
    <UIProvider reducedMotion>{node}</UIProvider>
  </StrictMode>
);
const drawer = (props: Partial<DrawerProps> = {}) =>
  app(
    <Drawer visible onClose={noop} title="Lift plan" {...props}>
      <Text>Body</Text>
    </Drawer>,
  );
const detail = (
  view: Partial<RecordDetailViewProps> = {},
  props: Partial<DrawerProps> = {},
) =>
  app(
    <Drawer
      visible
      onClose={noop}
      title="Job"
      hideHeader
      scrollable={false}
      {...props}
    >
      <RecordDetailView title="Job" onClose={noop} {...view} />
    </Drawer>,
  );
/** Clicks as a browser does. False when the page itself took the click. */
const click = (target: HTMLElement, init: MouseEventInit = {}) => {
  const event = new MouseEvent("click", {
    bubbles: true,
    cancelable: true,
    ...init,
  });
  act(() => {
    target.dispatchEvent(event);
  });
  return !event.defaultPrevented;
};

beforeEach(() => setWindowWidth(1280));

const owners = [
  {
    name: "Drawer",
    show: (props: Partial<DrawerProps>) =>
      drawer({ expandable: true, ...props }),
  },
  {
    name: "RecordDetailView",
    show: ({ visible, ...props }: Partial<DrawerProps>) =>
      detail(
        {
          expanded: props.expanded,
          defaultExpanded: props.defaultExpanded,
          onExpandedChange: props.onExpandedChange,
          onExpand: props.onExpand,
          expandHref: props.expandHref,
          expandLabel: props.expandLabel,
          collapseLabel: props.collapseLabel,
        },
        { visible: visible ?? true },
      ),
  },
];

describe.each(owners)("the expand button of a $name", ({ show }) => {
  it("widens the drawer and restores it", () => {
    const onExpandedChange = vi.fn();
    render(show({ onExpandedChange }));
    expect(isWide()).toBe(false);
    const button = getRole("button", expandName);
    press(button);
    expect(isWide()).toBe(true);
    // The same button, so the focus stays on it.
    expect(getRole("button", restoreName)).toBe(button);
    press(button);
    expect(isWide()).toBe(false);
    expect(onExpandedChange.mock.calls).toEqual([[true], [false]]);
  });

  it("sits right before the close button", () => {
    render(show({}));
    expect(getTestId("drawer-expand").nextElementSibling).toBe(
      getRole("button", "Close"),
    );
  });

  it("is not on a phone", () => {
    setWindowWidth(390);
    render(show({ expandHref: "/jobs/1" }));
    expect(queryTestId("drawer-expand")).toBeFalsy();
  });

  it("follows a controlled width", () => {
    const onExpandedChange = vi.fn();
    const { rerender } = render(show({ expanded: false, onExpandedChange }));
    press(getRole("button", expandName));
    expect(onExpandedChange).toHaveBeenCalledExactlyOnceWith(true);
    expect(isWide()).toBe(false);
    rerender(show({ expanded: true, onExpandedChange }));
    expect(isWide()).toBe(true);
    press(getRole("button", restoreName));
    expect(onExpandedChange).toHaveBeenLastCalledWith(false);
    expect(isWide()).toBe(true);
  });

  it.each([false, true])(
    "opens at its first width again, expanded: %s",
    (defaultExpanded) => {
      const { rerender } = render(show({ defaultExpanded }));
      expect(isWide()).toBe(defaultExpanded);
      press(getTestId("drawer-expand"));
      expect(isWide()).toBe(!defaultExpanded);
      rerender(show({ defaultExpanded, visible: false }));
      expect(queryTestId("side-drawer")).toBeFalsy();
      rerender(show({ defaultExpanded }));
      expect(isWide()).toBe(defaultExpanded);
    },
  );

  it("runs onExpand instead of widening", () => {
    const onExpand = vi.fn();
    render(show({ onExpand }));
    press(getRole("button", expandName));
    expect(onExpand).toHaveBeenCalledTimes(1);
    expect(isWide()).toBe(false);
  });

  it("is one real link with an address", () => {
    render(show({ expandHref: "/jobs/1" }));
    const link = getRole("link", expandName);
    expect(link.tagName).toBe("A");
    expect(link.getAttribute("href")).toBe("/jobs/1");
    expect(link.querySelector("a, button, [role=button]")).toBeNull();
    expect(link.parentElement?.closest("a, button, [role=button]")).toBeNull();
    expect(click(link)).toBe(true);
    expect(isWide()).toBe(false);
  });

  it("lets onExpand take a plain click, and the browser the others", () => {
    const onExpand = vi.fn();
    render(show({ onExpand, expandHref: "/jobs/1" }));
    const link = getRole("link", expandName);
    expect(click(link, { ctrlKey: true })).toBe(true);
    expect(onExpand).not.toHaveBeenCalled();
    expect(click(link)).toBe(false);
    expect(onExpand).toHaveBeenCalledTimes(1);
  });

  it("takes other words", () => {
    render(show({ expandLabel: "Wider", collapseLabel: "Narrower" }));
    press(getRole("button", "Wider"));
    expect(queryRole("button", "Narrower")).toBeTruthy();
  });
});

it("is off in a plain Drawer and on in a RecordDetailView", () => {
  const { rerender } = render(drawer());
  expect(queryTestId("drawer-expand")).toBeFalsy();
  rerender(detail());
  expect(queryTestId("drawer-expand")).toBeTruthy();
  rerender(detail({ expandable: false }));
  expect(queryTestId("drawer-expand")).toBeFalsy();
});

it("shows once when the drawer has a header too", () => {
  render(
    detail({ defaultExpanded: true }, { hideHeader: false, expandable: true }),
  );
  expect(
    document.querySelectorAll('[data-testid="drawer-expand"]'),
  ).toHaveLength(1);
  expect(isWide()).toBe(true);
  press(getRole("button", restoreName));
  expect(isWide()).toBe(false);
});

it("takes what the drawer around it says", () => {
  const onExpandedChange = vi.fn();
  render(
    detail(
      {},
      { defaultExpanded: true, onExpandedChange, collapseLabel: "Back" },
    ),
  );
  press(getRole("button", "Back"));
  expect(onExpandedChange).toHaveBeenCalledExactlyOnceWith(false);
  expect(isWide()).toBe(false);
});

it("needs a page to open outside a drawer", () => {
  const { rerender } = render(app(<RecordDetailView title="Job" />));
  expect(queryTestId("drawer-expand")).toBeFalsy();
  rerender(app(<RecordDetailView title="Job" expandHref="/jobs/1" />));
  expect(queryRole("link", expandName)).toBeTruthy();
});

it.each([
  ["Dialog", Dialog],
  ["BottomSheet", BottomSheet],
])("is not in a %s that a drawer opened", (_, Panel) => {
  render(
    app(
      <Drawer visible onClose={noop} title="Job">
        <Panel visible onClose={noop} title="Part">
          <RecordDetailView title="Part" />
        </Panel>
      </Drawer>,
    ),
  );
  expect(queryTestId("drawer-expand")).toBeFalsy();
});

it("still asks before Escape discards from a wide drawer", async () => {
  const onClose = vi.fn();
  const Page = () => {
    const [open, setOpen] = useState(true);
    return (
      <Drawer
        visible={open}
        onClose={() => {
          onClose();
          setOpen(false);
        }}
        title="Job"
        expandable
        defaultExpanded
        dirty
        footer={<Text>Save</Text>}
      >
        <Text>Body</Text>
      </Drawer>
    );
  };
  render(app(<Page />));
  expect(getTestId("side-drawer").textContent).toContain("Save");
  pressKey("Escape");
  expect(onClose).not.toHaveBeenCalled();
  press(getRole("button", "Discard"));
  await wait();
  expect(onClose).toHaveBeenCalledTimes(1);
});
