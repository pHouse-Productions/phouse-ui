// @vitest-environment happy-dom
import { createRef, useState } from "react";
import type { ScrollViewInstance } from "react-native";
import { describe, expect, it, vi } from "vitest";
import {
  Button,
  Dialog,
  Drawer,
  Input,
  Text,
  UIProvider,
  type DrawerProps,
} from "../index";
import {
  getRole,
  getTestId,
  queryRole,
  queryTestId,
  wait,
} from "../testing/queries";
import { press, pressKey, render, setWindowWidth } from "../testing/render";

describe("Dialog noticeTray, footerDock, and scroll controls", () => {
  it("docks noticeTray above the footer and unmounts it on dismiss", async () => {
    const Demo = () => {
      const [showNotice, setShowNotice] = useState(true);
      return (
        <UIProvider reducedMotion>
          <Dialog
            visible
            onClose={vi.fn()}
            title="Approve scope"
            noticeTray={
              showNotice ? (
                <Button
                  size="sm"
                  variant="ghost"
                  onPress={() => setShowNotice(false)}
                >
                  Dismiss notice
                </Button>
              ) : undefined
            }
            footer={<Button>Save</Button>}
          >
            <Text>Body</Text>
          </Dialog>
        </UIProvider>
      );
    };
    render(<Demo />);
    const tray = getTestId("dialog-notice-tray");
    const save = getRole("button", "Save");
    expect(
      tray.compareDocumentPosition(save) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();

    press(getRole("button", "Dismiss notice"));
    await wait(20);
    expect(queryTestId("dialog-notice-tray")).toBeNull();
    expect(getRole("button", "Save")).toBeTruthy();
  });

  it("swaps footerDock into the footer slot and restores footer when cleared", () => {
    const Demo = () => {
      const [docked, setDocked] = useState(true);
      return (
        <UIProvider reducedMotion>
          <Dialog
            visible
            onClose={vi.fn()}
            title="Job notes"
            footer={<Button>Done</Button>}
            footerDock={
              docked ? (
                <Button onPress={() => setDocked(false)}>Close composer</Button>
              ) : undefined
            }
          >
            <Text>Details</Text>
          </Dialog>
        </UIProvider>
      );
    };
    render(<Demo />);
    expect(getTestId("dialog-footer-dock")).toBeTruthy();
    expect(queryRole("button", "Done")).toBeUndefined();

    press(getRole("button", "Close composer"));
    expect(queryTestId("dialog-footer-dock")).toBeNull();
    expect(getRole("button", "Done")).toBeTruthy();
  });

  it("forwards scrollRef and scrollEnabled and preserves dirty discard guard", async () => {
    const scrollRef = createRef<ScrollViewInstance>();
    const onClose = vi.fn();
    render(
      <UIProvider reducedMotion>
        <Dialog
          visible
          dirty
          dirtyMessage="Signature not saved."
          onClose={onClose}
          title="Sign off"
          scrollRef={scrollRef}
          scrollEnabled={false}
          noticeTray={<Text>Notice</Text>}
          footerDock={
            <Input aria-label="Note" value="" onChangeText={vi.fn()} />
          }
        >
          <Text>Pad</Text>
        </Dialog>
      </UIProvider>,
    );
    expect(scrollRef.current).toBeTruthy();
    pressKey("Escape");
    await wait();
    expect(onClose).not.toHaveBeenCalled();
    expect(
      queryRole("alertdialog", "Discard your changes?")?.textContent,
    ).toContain("Signature not saved.");
  });
});

describe("Drawer has the same docks as Dialog", () => {
  it.each([
    ["side panel", 1280, false],
    ["docked panel", 1280, true],
    ["bottom sheet", 390, false],
  ])("in a %s", async (_, width, docked) => {
    setWindowWidth(width);
    const scrollRef = createRef<ScrollViewInstance>();
    const drawer = (props: Partial<DrawerProps> = {}) => (
      <UIProvider reducedMotion>
        <Drawer
          visible
          docked={docked}
          onClose={vi.fn()}
          title="Job"
          scrollRef={scrollRef}
          footer={<Button>Save</Button>}
          {...props}
        >
          <Text>Body</Text>
        </Drawer>
      </UIProvider>
    );
    const { rerender } = render(drawer());
    expect(queryTestId("drawer-notice-tray")).toBeNull();
    expect(queryTestId("drawer-footer-dock")).toBeNull();
    expect(getRole("button", "Save")).toBeTruthy();
    const overflow = () =>
      getComputedStyle(scrollRef.current as unknown as HTMLElement).overflowY;
    expect(overflow()).toBe("auto");

    rerender(
      drawer({
        noticeTray: <Text>Unsaved</Text>,
        footerDock: <Text>Composer</Text>,
        scrollEnabled: false,
      }),
    );
    await wait(20);
    expect(getTestId("drawer-notice-tray").textContent).toBe("Unsaved");
    expect(getTestId("drawer-footer-dock").textContent).toBe("Composer");
    expect(queryRole("button", "Save")).toBeUndefined();
    expect(overflow()).toBe("hidden");
  });
});
