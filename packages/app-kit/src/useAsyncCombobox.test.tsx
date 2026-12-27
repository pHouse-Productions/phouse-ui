// @vitest-environment happy-dom
import { Combobox, type SelectOption } from "@phouse/ui";
import { act, useState } from "react";
import { describe, expect, it, vi } from "vitest";
import {
  createServer,
  getRole,
  getTestId,
  press,
  queryTestId,
  renderApp,
  type,
  wait,
} from "./testing";
import {
  useAsyncCombobox,
  type AsyncComboboxRequest,
  type UseAsyncComboboxOptions,
} from "./useAsyncCombobox";

const option = (value: string): SelectOption => ({
  value,
  label: value.toUpperCase(),
});
type Options = Partial<
  Omit<UseAsyncComboboxOptions, "multiple" | "value" | "onValueChange">
>;

const mount = (options: Options = {}, initial: string[] = []) => {
  const server = createServer<AsyncComboboxRequest, readonly SelectOption[]>();
  const onValueChange = vi.fn();
  const Host = () => {
    const [value, setValue] = useState<readonly string[]>(initial);
    const sites = useAsyncCombobox({
      queryKey: ["sites"],
      queryFn: server.queryFn,
      searchDebounceMs: 0,
      ...options,
      multiple: true,
      value,
      onValueChange: (next) => {
        onValueChange(next);
        setValue(next);
      },
    });
    return <Combobox label="Sites" testID="sites" {...sites.comboboxProps} />;
  };
  return { server, onValueChange, ...renderApp(<Host />) };
};
const open = async () => {
  press(getTestId("sites"));
  await wait();
};
const search = () => document.querySelector("input");
const options = () =>
  [...document.querySelectorAll('[role="option"]')].map((item) =>
    item.getAttribute("aria-label"),
  );
const chips = () =>
  [...document.querySelectorAll('[aria-label^="Remove "]')].map((chip) =>
    chip.getAttribute("aria-label"),
  );

describe("searching", () => {
  it("sends nothing until the list opens", async () => {
    const { server } = mount();
    await wait();
    expect(server.count()).toBe(0);
    await open();
    expect(server.count()).toBe(1);
    expect(server.request().search).toBe("");
  });

  it("drops a slow answer to an old search", async () => {
    const { server } = mount();
    await open();
    await server.answer([option("ash")]);
    type(search(), "b");
    type(search(), "ba");
    await wait();
    expect(server.request(-2).signal.aborted).toBe(true);
    await server.answer([option("bay")]);
    await server.answer([option("wrong")], -2);
    expect(options()).toEqual(["BAY"]);
    expect(search()?.value).toBe("ba");
  });

  it("keeps the picks and their labels across searches", async () => {
    const { server, onValueChange } = mount(
      { selectedOptions: [option("saved")] },
      ["saved"],
    );
    expect(chips()).toEqual(["Remove SAVED"]);
    await open();
    await server.answer([option("ash")]);
    press(getRole("option", "ASH"));
    type(search(), "b");
    await wait();
    await server.answer([option("bay")]);
    press(getRole("option", "BAY"));
    expect(onValueChange).toHaveBeenLastCalledWith(["saved", "ash", "bay"]);
    expect(chips()).toEqual(["Remove SAVED", "Remove ASH", "Remove BAY"]);
  });

  it("shows a failed search and tries it again", async () => {
    const { server } = mount();
    await open();
    await server.fail("Offline");
    expect(getTestId("picker-popover").textContent).toContain("Offline");
    press(getRole("button", "Try again"));
    await wait();
    await server.answer([option("ash")]);
    expect(options()).toEqual(["ASH"]);
  });
});

describe("creating", () => {
  const openWith = async (text: string, onCreate: Options["onCreate"]) => {
    const app = mount({ onCreate, invalidateKeys: [["jobs"]] });
    await open();
    await app.server.answer([option("ash")]);
    type(search(), text);
    await wait();
    await app.server.answer([]);
    return app;
  };

  it("picks the new record, with its label, and loads the lists again", async () => {
    const app = await openWith("Dock", async (label) => ({
      value: "new-1",
      label,
    }));
    app.client.setQueryData(["jobs"], []);
    await act(async () => {
      press(getTestId("combobox-create"));
      await new Promise((resolve) => setTimeout(resolve, 5));
    });
    expect(app.onValueChange).toHaveBeenLastCalledWith(["new-1"]);
    expect(chips()).toEqual(["Remove Dock"]);
    expect(app.client.getQueryState(["jobs"])?.isInvalidated).toBe(true);
  });

  it("adds to picks made while the record was being saved", async () => {
    let save = (_option: SelectOption) => {};
    const app = await openWith(
      "a",
      () => new Promise((resolve) => (save = resolve)),
    );
    press(getTestId("combobox-create"));
    await wait();
    type(search(), "");
    await wait();
    press(getRole("option", "ASH"));
    await act(async () => {
      save({ value: "new-1", label: "A" });
      await new Promise((resolve) => setTimeout(resolve, 5));
    });
    expect(app.onValueChange).toHaveBeenLastCalledWith(["ash", "new-1"]);
  });

  it("shows why it failed and keeps the text", async () => {
    const app = await openWith("Dock", () =>
      Promise.reject(new Error("Name taken")),
    );
    await act(async () => {
      press(getTestId("combobox-create"));
      await new Promise((resolve) => setTimeout(resolve, 5));
    });
    expect(document.body.textContent).toContain("Name taken");
    expect(search()?.value).toBe("Dock");
    expect(app.onValueChange).not.toHaveBeenCalled();
    expect(queryTestId("combobox-create")).not.toBeNull();
  });
});
