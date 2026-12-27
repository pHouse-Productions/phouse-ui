// @vitest-environment happy-dom
import { act } from "react";
import { Pressable, Text, TextInput, View } from "react-native";
import { describe, expect, it, vi } from "vitest";
import {
  press,
  pressKey,
  releaseKey,
  render,
  renderHook,
} from "../testing/render";
import type { SelectOption } from "../components/selectOptions";
import { useSelect, type UseSelectOptions } from "./useSelect";

type Site = "harbor" | "mill" | "pier" | "yard";
type Options = UseSelectOptions<SelectOption<Site>>;
const options = [
  { value: "harbor", label: "Harbor Point" },
  { value: "mill", label: "Mill Row", disabled: true },
  { value: "pier", label: "Pier 9", description: "Harbor district" },
  { value: "yard", label: "Rail Yard" },
] as const;

const setup = (overrides: Partial<Options> = {}) =>
  renderHook((props: Options) => useSelect(props), { options, ...overrides });

describe("useSelect", () => {
  it("chooses, reports, closes and clears", () => {
    const onValueChange = vi.fn();
    const hook = setup({ onValueChange });
    act(() => hook.current.open());
    act(() => hook.current.selectOption("pier"));
    expect(hook.current).toMatchObject({
      value: "pier",
      isOpen: false,
      selectedOption: { label: "Pier 9" },
    });
    act(() => hook.current.clear());
    expect(hook.current.value).toBeNull();
    expect(onValueChange.mock.calls).toEqual([["pier"], [null]]);
  });

  it("never chooses a disabled option", () => {
    const hook = setup({ defaultOpen: true });
    act(() => hook.current.selectOption("mill"));
    expect(hook.current).toMatchObject({ value: null, isOpen: true });
  });

  it("follows a controlled value, including null", () => {
    const onValueChange = vi.fn();
    const hook = setup({ value: null, defaultValue: "yard", onValueChange });
    act(() => hook.current.selectOption("pier"));
    expect(onValueChange).toHaveBeenCalledWith("pier");
    expect(hook.current.value).toBeNull();
  });

  it("filters, highlights the first match and starts fresh on reopen", () => {
    const hook = setup({ defaultValue: "yard" });
    act(() => hook.current.open());
    expect(hook.current.highlightedIndex).toBe(3);
    act(() => hook.current.setQuery("harbor"));
    expect(hook.current.options.map(({ value }) => value)).toEqual([
      "harbor",
      "pier",
    ]);
    expect(hook.current.highlightedIndex).toBe(0);
    act(() => hook.current.setQuery("zzz"));
    expect(hook.current).toMatchObject({ options: [], highlightedIndex: -1 });
    act(() => hook.current.close());
    act(() => hook.current.open());
    expect(hook.current).toMatchObject({ query: "", highlightedIndex: 3 });
    expect(hook.current.options).toHaveLength(4);
  });

  it("accepts your own filter", () => {
    const hook = setup({
      filter: (all, query) =>
        all.filter(({ label }) => label.startsWith(query)),
    });
    act(() => hook.current.setQuery("P"));
    expect(hook.current.options.map(({ value }) => value)).toEqual(["pier"]);
  });
});

const Picker = (props: Partial<Options>) => {
  const select = useSelect<SelectOption<Site>>({ options, ...props });
  return (
    <View>
      <Pressable {...select.getTriggerProps()} testID="trigger">
        <Text>{select.selectedOption?.label ?? "None"}</Text>
      </Pressable>
      {select.isOpen && (
        <View>
          <TextInput {...select.getSearchProps()} testID="search" />
          <View {...select.getListProps()}>
            {select.options.map((option, index) => (
              <Pressable key={option.value} {...select.getOptionProps(index)}>
                <Text>{option.label}</Text>
              </Pressable>
            ))}
          </View>
        </View>
      )}
    </View>
  );
};

const mount = (props: Partial<Options> = {}) => {
  const { container } = render(<Picker {...props} />);
  const find = (selector: string) => {
    const element = container.querySelector(selector);
    if (!element) throw new Error(`No ${selector}`);
    return element;
  };
  const trigger = find('[data-testid="trigger"]');
  const highlighted = () => {
    const id = trigger.getAttribute("aria-activedescendant");
    return id && document.getElementById(id)?.textContent;
  };
  return { container, find, trigger, highlighted };
};

describe("useSelect keyboard", () => {
  it("opens, skips disabled options, wraps and chooses", () => {
    const { container, trigger, highlighted } = mount();
    expect(trigger.getAttribute("role")).toBe("combobox");
    pressKey("ArrowDown", trigger);
    expect(trigger.getAttribute("aria-expanded")).toBe("true");
    pressKey("ArrowDown", trigger);
    expect(highlighted()).toBe("Harbor Point");
    pressKey("ArrowDown", trigger);
    expect(highlighted()).toBe("Pier 9");
    pressKey("ArrowUp", trigger);
    pressKey("ArrowUp", trigger);
    expect(highlighted()).toBe("Rail Yard");
    pressKey("Enter", trigger);
    expect(trigger.textContent).toBe("Rail Yard");
    expect(container.querySelector('[role="listbox"]')).toBeNull();
  });

  it("acts once when a key press also becomes onPress", () => {
    const { trigger } = mount();
    pressKey("Enter", trigger);
    releaseKey("Enter", trigger);
    expect(trigger.getAttribute("aria-expanded")).toBe("true");
  });

  it("closes on Escape and keeps the choice", () => {
    const { trigger } = mount({ defaultValue: "pier" });
    press(trigger);
    pressKey("ArrowDown", trigger);
    pressKey("Escape", trigger);
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    expect(trigger.textContent).toBe("Pier 9");
  });

  it("moves and chooses from the search field, where space is text", () => {
    const { find, trigger } = mount({ defaultOpen: true });
    const search = find('[data-testid="search"]');
    pressKey("ArrowDown", search);
    pressKey(" ", search);
    expect(trigger.getAttribute("aria-expanded")).toBe("true");
    pressKey("Enter", search);
    expect(trigger.textContent).toBe("Harbor Point");
  });

  it("marks the chosen option", () => {
    const { container } = mount({ defaultValue: "pier", defaultOpen: true });
    expect(
      container.querySelector('[role="option"][aria-selected="true"]')
        ?.textContent,
    ).toBe("Pier 9");
  });
});

describe("useSelect with options that shrink while open", () => {
  it("restarts the arrows from the visible list", () => {
    const options = ["a", "b", "c", "d"].map((value) => ({
      value,
      label: value,
    }));
    const select = renderHook(useSelect<{ value: string; label: string }>, {
      options,
      defaultOpen: true,
    });
    act(() => select.current.setHighlightedIndex(3));
    select.rerender({ options: options.slice(0, 3), defaultOpen: true });
    expect(select.current.highlightedIndex).toBe(-1);
    act(() => void select.current.handleKey({ key: "ArrowDown" }));
    expect(select.current.highlightedIndex).toBe(0);

    act(() => select.current.setHighlightedIndex(2));
    select.rerender({ options: options.slice(0, 2), defaultOpen: true });
    act(() => void select.current.handleKey({ key: "ArrowUp" }));
    expect(select.current.highlightedIndex).toBe(1);
  });
});
