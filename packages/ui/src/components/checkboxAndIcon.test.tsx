// @vitest-environment happy-dom
import X from "lucide-react-native/icons/x";
import { describe, expect, it, vi } from "vitest";
import {
  Checkbox,
  createTheme,
  IconButton,
  themePresets,
  UIProvider,
  type CheckboxProps,
  type IconButtonProps,
} from "../index";
import { getRole } from "../testing/queries";
import { press, render } from "../testing/render";

describe("the icon color of an IconButton", () => {
  const muted = "#123456";
  const { colors } = themePresets.executiveLight;
  const inkOf = (props: Partial<IconButtonProps>) => {
    render(
      <UIProvider
        preset={createTheme("executiveLight", {
          components: { IconButton: { icon: { color: muted, top: 3 } } },
        })}
      >
        <IconButton icon={X} aria-label="Close" {...props} />
      </UIProvider>,
    );
    const button = getRole("button", "Close");
    const icon = button.querySelector("svg");
    // The rest of the theme's icon slot always applies.
    expect(
      icon?.parentElement && getComputedStyle(icon.parentElement).top,
    ).toBe("3px");
    return icon?.getAttribute("stroke");
  };

  it.each<[string, Partial<IconButtonProps>, string]>([
    ["plain", {}, muted],
    ["outline", { variant: "outline" }, muted],
    ["secondary", { variant: "secondary" }, muted],
    ["disabled", { disabled: true }, colors.textSubtle],
    ["primary", { variant: "primary" }, colors.onAccent],
    ["danger", { variant: "danger" }, colors.onDanger],
    ["quiet danger", { tone: "danger" }, colors.dangerText],
    ["disabled danger", { tone: "danger", disabled: true }, colors.textSubtle],
    [
      "own style",
      { disabled: true, styles: { icon: { color: "#654321" } } },
      "#654321",
    ],
  ])("fits a %s button", (_, props, color) => {
    expect(inkOf(props)).toBe(color);
  });
});

describe("Checkbox words", () => {
  const show = (props: Partial<CheckboxProps> = {}) => {
    const onCheckedChange = vi.fn();
    const { container } = render(
      <UIProvider>
        <Checkbox
          label="Night shift"
          checked={false}
          onCheckedChange={onCheckedChange}
          {...props}
        />
      </UIProvider>,
    );
    return {
      container,
      onCheckedChange,
      box: getRole("checkbox", "Night shift"),
    };
  };

  it("hides the label but keeps the name", () => {
    const { container, box, onCheckedChange } = show({ hideLabel: true });
    expect(container.textContent).toBe("");
    press(box);
    expect(onCheckedChange).toHaveBeenCalledExactlyOnceWith(true);
  });

  it.each([false, true])(
    "shows and links a hint, hidden label %s",
    (hideLabel) => {
      const { container, box } = show({ hideLabel, hint: "Pays 10% more." });
      expect(container.textContent).toBe(
        `${hideLabel ? "" : "Night shift"}Pays 10% more.`,
      );
      const id = box.getAttribute("aria-describedby") ?? "";
      expect(document.getElementById(id)?.textContent).toBe("Pays 10% more.");
    },
  );

  it("leaves nothing behind for empty words", () => {
    const warn = vi.spyOn(console, "error").mockImplementation(() => {});
    const { container, box } = show({ hint: "", description: "" });
    expect(container.textContent).toBe("Night shift");
    expect(box.hasAttribute("aria-describedby")).toBe(false);
    expect(warn).not.toHaveBeenCalled();
    warn.mockRestore();
  });
});
