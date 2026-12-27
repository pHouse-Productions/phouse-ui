// @vitest-environment happy-dom
import { StrictMode, useState } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  Button,
  CheckMark,
  Dialog,
  Text,
  TextArea,
  UIProvider,
  type TextAreaProps,
} from "../index";
import { getRole, getTestId, wait } from "../testing/queries";
import {
  press,
  render,
  reportWidth,
  setWindowWidth,
  type,
} from "../testing/render";

describe("a full dialog", () => {
  const show = (width: number) => {
    setWindowWidth(width);
    const save = vi.fn();
    render(
      <StrictMode>
        <UIProvider>
          <Dialog
            visible
            onClose={vi.fn()}
            title="Edit report"
            size="full"
            footer={<Button onPress={save}>Save</Button>}
          >
            <Text>Body</Text>
          </Dialog>
        </UIProvider>
      </StrictMode>,
    );
    return { save, panel: getRole("dialog", "Edit report") };
  };

  it("covers a phone from edge to edge", async () => {
    const { panel, save } = show(390);
    await wait();
    const frame = getComputedStyle(panel);
    expect(frame.borderTopLeftRadius).toMatch(/^0(px)?$/);
    expect(frame.borderTopWidth).toMatch(/^0(px)?$/);
    expect(panel.parentElement?.style.maxWidth).toBe("");
    press(getRole("button", "Save"));
    expect(save).toHaveBeenCalledTimes(1);
  });

  it.each([390, 1280])("gives its body the free height at %ipx", (width) => {
    show(width);
    const body = [...document.querySelectorAll("*")].find(
      (element) => element.textContent === "Body",
    )?.parentElement;
    const { flexBasis, flexGrow, minHeight } = getComputedStyle(body!);
    expect(flexGrow).toBe("1");
    expect(flexBasis).toMatch(/^0(px|%)?$/);
    expect(minHeight).toMatch(/^0(px)?$/);
  });

  it("leaves a margin on a wide screen", () => {
    const { panel } = show(1280);
    expect(panel.parentElement?.style.marginTop).toBe("24px");
    expect(panel.parentElement?.style.marginBottom).toBe("24px");
    expect(getComputedStyle(panel).borderTopLeftRadius).not.toMatch(/^0/);
  });
});

describe("TextArea with autoGrow", () => {
  let fieldWidth = 300;
  beforeEach(() => {
    fieldWidth = 300;
    // The test page has no layout: a line has 10 letters at 300px, and 20px of height.
    vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockImplementation(
      () => fieldWidth,
    );
    vi.spyOn(
      HTMLTextAreaElement.prototype,
      "scrollHeight",
      "get",
    ).mockImplementation(function (this: HTMLTextAreaElement) {
      return Math.ceil(this.value.length / (fieldWidth / 30)) * 20 + 16;
    });
    return () => vi.restoreAllMocks();
  });
  const show = (props: Partial<TextAreaProps> = {}) => {
    const Form = () => {
      const [value, setValue] = useState("");
      return (
        <TextArea
          label="Notes"
          value={value}
          onChangeText={setValue}
          testID="notes"
          {...props}
        />
      );
    };
    render(
      <StrictMode>
        <UIProvider>
          <Form />
        </UIProvider>
      </StrictMode>,
    );
  };
  const notes = () => getTestId("notes").style;

  it("grows and shrinks with its text", () => {
    show({ autoGrow: true });
    type(getTestId("notes"), "x".repeat(100));
    expect(notes().height).toBe("216px");
    expect(notes().overflowY).toBe("hidden");
    type(getTestId("notes"), "x");
    expect(notes().height).toBe("36px");
    // Never below its rows, so a press anywhere in the box lands in the field.
    expect(Number.parseFloat(notes().minHeight)).toBeGreaterThan(36);
  });

  it("scrolls from its limit", () => {
    show({ autoGrow: true, maxAutoGrowHeight: 120 });
    type(getTestId("notes"), "x".repeat(100));
    expect(notes().maxHeight).toBe("118px");
    expect(notes().overflowY).toBe("auto");
  });

  it("measures again when it gets narrower, and not while it is hidden", () => {
    show({ autoGrow: true });
    type(getTestId("notes"), "x".repeat(100));
    const frame = getTestId("notes").parentElement;
    if (!frame) throw new Error("No frame");
    fieldWidth = 150;
    reportWidth(frame, 150);
    expect(notes().height).toBe("416px");
    fieldWidth = 0;
    reportWidth(frame, 0);
    expect(notes().height).toBe("416px");
    // What it changed to measure is back as it was.
    expect(frame.style.height).toBe("");
  });

  it("leaves other text areas alone", () => {
    show();
    type(getTestId("notes"), "x".repeat(100));
    expect(notes().height).toBe("");
  });
});

it("draws a CheckMark on its own", () => {
  const view = render(
    <UIProvider>
      <CheckMark checked />
    </UIProvider>,
  );
  expect(view.container.querySelector("svg")).not.toBeNull();
  view.rerender(
    <UIProvider>
      <CheckMark checked={false} />
    </UIProvider>,
  );
});
