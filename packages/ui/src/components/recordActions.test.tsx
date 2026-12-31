// @vitest-environment happy-dom
import Ban from "lucide-react-native/icons/ban";
import { useState, type ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import {
  Input,
  RecordActionBar,
  RecordActionMenu,
  RecordSaveBar,
  RecordShell,
  UIProvider,
  type RecordAction,
  type RecordSecondarySave,
  type RecordShellProps,
} from "../index";
import { createDeferred } from "../testing/deferred";
import {
  getRole,
  getTestId,
  queryRole,
  queryTestId,
  wait,
} from "../testing/queries";
import { press, render, setWindowWidth, type } from "../testing/render";

const noop = () => undefined;
const app = (node: ReactNode) => <UIProvider reducedMotion>{node}</UIProvider>;
const make = (
  id: string,
  slot: RecordAction["slot"],
  extra: Partial<RecordAction> = {},
): RecordAction => ({ id, slot, label: id, icon: Ban, run: vi.fn(), ...extra });
const isOff = (name: string) =>
  getRole("button", name).getAttribute("aria-disabled") === "true";
const describedBy = (element: HTMLElement) =>
  document.getElementById(element.getAttribute("aria-describedby") ?? "")
    ?.textContent;
const menuItems = () =>
  [...document.querySelectorAll('[role="menuitem"], [role="separator"]')].map(
    (el) => el.getAttribute("aria-label") ?? "---",
  );

describe("RecordActionBar", () => {
  it("turns off an unavailable action and says why", () => {
    const run = vi.fn();
    render(
      app(
        <RecordActionBar
          placement="bar"
          run={run}
          actions={[
            make("Send", "bar", { unavailable: "Add a contact first." }),
            make("Copy", "bar", { description: "Not shown here." }),
          ]}
        />,
      ),
    );
    expect(isOff("Send")).toBe(true);
    expect(describedBy(getRole("button", "Send"))).toBe(
      "Send: Add a contact first.",
    );
    expect(document.body.textContent).not.toContain("Not shown here.");
    press(getRole("button", "Send"));
    expect(run).not.toHaveBeenCalled();
    press(getRole("button", "Copy"));
    expect(run).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ id: "Copy" }),
    );
  });

  it("shows a footer hint above the buttons", () => {
    const { container } = render(
      app(
        <RecordActionBar
          placement="footer"
          run={noop}
          actions={[make("Finish", "footer", { description: "It is over." })]}
        />,
      ),
    );
    expect(container.textContent).toBe("It is over.Finish");
  });

  it.each([1280, 390])("puts a summary before the footer at %ipx", (width) => {
    setWindowWidth(width);
    const show = (
      placement: "bar" | "footer",
      actions: RecordAction[],
      summary: ReactNode,
    ) =>
      app(
        <RecordActionBar
          placement={placement}
          run={noop}
          actions={actions}
          summary={summary}
        />,
      );
    const finish = [make("Finish", "footer")];
    const warn = vi.spyOn(console, "error").mockImplementation(noop);
    const { container, rerender } = render(show("footer", finish, "$120"));
    expect(container.textContent).toBe("$120Finish");
    rerender(show("footer", [], 0));
    expect(container.textContent).toBe("0");
    expect(queryRole("group", "Summary")).toBeDefined();
    rerender(show("bar", finish, "$120"));
    expect(container.textContent).toBe("Finish");
    for (const empty of ["", null, false, undefined]) {
      rerender(show("footer", finish, empty));
      expect(container.textContent).toBe("Finish");
      rerender(show("footer", [], empty));
      expect(queryRole("group", "Summary")).toBeUndefined();
    }
    expect(warn).not.toHaveBeenCalled();
    warn.mockRestore();
  });

  it("marks the pending action busy and turns the others off", () => {
    render(
      app(
        <RecordActionBar
          placement="bar"
          run={noop}
          pendingId="Send"
          actions={[make("Send", "bar"), make("Copy", "bar")]}
        />,
      ),
    );
    expect(getRole("button", "Send").getAttribute("aria-busy")).toBe("true");
    expect(isOff("Send")).toBe(true);
    expect(isOff("Copy")).toBe(true);
    expect(getRole("button", "Copy").getAttribute("aria-busy")).toBe("false");
  });
});

describe("RecordActionMenu", () => {
  it("draws nothing without actions", () => {
    const { container } = render(
      app(<RecordActionMenu actions={[]} run={noop} testID="more" />),
    );
    expect(queryTestId("more")).toBeNull();
    expect(container.textContent).toBe("");
  });

  it.each([1280, 390])("lists and runs its actions at %ipx", async (width) => {
    setWindowWidth(width);
    const run = vi.fn();
    render(
      app(
        <RecordActionMenu
          aria-label="Job actions"
          run={run}
          actions={[
            make("Archive", "menu", { description: "Hides it from lists." }),
            make("Merge", "menu", { unavailable: "Nothing to merge." }),
            make("Delete", "menu", {
              tone: "danger",
              accessibilityLabel: "Delete job",
            }),
          ]}
        />,
      ),
    );
    press(getRole("button", "Job actions"));
    await wait();
    expect(menuItems()).toEqual(["Archive", "Merge", "---", "Delete job"]);
    expect(describedBy(getRole("menuitem", "Archive"))).toBe(
      "Hides it from lists.",
    );
    const merge = getRole("menuitem", "Merge");
    expect(merge.getAttribute("aria-disabled")).toBe("true");
    expect(describedBy(merge)).toBe("Nothing to merge.");
    press(getRole("menuitem", "Delete job"));
    expect(run).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ id: "Delete" }),
    );
    await wait(300);
    expect(queryRole("menuitem", "Archive")).toBeUndefined();
  });
});

describe("RecordSaveBar", () => {
  const bar = (extra: Partial<Parameters<typeof RecordSaveBar>[0]>) =>
    app(<RecordSaveBar dirty onSave={noop} onDiscard={noop} {...extra} />);

  it("draws nothing without edits", () => {
    const { container } = render(bar({ dirty: false, summary: "7.5 hours" }));
    expect(container.textContent).toBe("");
  });

  it("saves and discards", () => {
    const onSave = vi.fn();
    const onDiscard = vi.fn();
    render(bar({ onSave, onDiscard, summary: "7.5 hours" }));
    expect(document.body.textContent).toContain("7.5 hours");
    press(getRole("button", "Save changes"));
    press(getRole("button", "Discard"));
    expect(onSave).toHaveBeenCalledOnce();
    expect(onDiscard).toHaveBeenCalledOnce();
  });

  it("says why it cannot save, and still discards", () => {
    const onSave = vi.fn();
    render(bar({ onSave, blocked: "Pick a site." }));
    expect(isOff("Save changes")).toBe(true);
    expect(describedBy(getRole("button", "Save changes"))).toBe("Pick a site.");
    press(getRole("button", "Save changes"));
    expect(onSave).not.toHaveBeenCalled();
    expect(isOff("Discard")).toBe(false);
  });

  it("leaves no bare text behind for empty words", () => {
    // React Native only allows text inside `Text`, and React Native Web warns.
    const warn = vi.spyOn(console, "error").mockImplementation(noop);
    render(
      app(
        <>
          <RecordSaveBar
            dirty
            onSave={noop}
            onDiscard={noop}
            summary=""
            blocked=""
          />
          <RecordActionBar
            placement="footer"
            run={noop}
            actions={[make("Finish", "footer", { description: "" })]}
          />
        </>,
      ),
    );
    expect(warn).not.toHaveBeenCalled();
    warn.mockRestore();
    expect(getRole("button", "Finish").hasAttribute("aria-describedby")).toBe(
      false,
    );
  });

  describe("with a second save", () => {
    const second = (
      extra: Partial<RecordSecondarySave> = {},
      props: Partial<Parameters<typeof RecordSaveBar>[0]> = {},
    ) =>
      bar({
        ...props,
        secondarySave: { label: "Save and send", onPress: noop, ...extra },
      });
    const isSpinning = (name: string) =>
      getRole("button", name).getAttribute("aria-busy") === "true";

    it.each([1280, 390])("puts it before the main one at %ipx", (width) => {
      setWindowWidth(width);
      const onPress = vi.fn();
      const onSave = vi.fn();
      render(second({ onPress, icon: Ban }, { onSave }));
      expect(
        [...document.querySelectorAll("button")].map((el) => el.textContent),
      ).toEqual(["Discard", "Save and send", "Save changes"]);
      press(getTestId("record-save-secondary"));
      expect(onPress).toHaveBeenCalledExactlyOnceWith();
      expect(onSave).not.toHaveBeenCalled();
    });

    it("has its own reason, and leaves the main one on", () => {
      const onPress = vi.fn();
      render(second({ onPress, blocked: "Add an email." }));
      expect(isOff("Save and send")).toBe(true);
      expect(isOff("Save changes")).toBe(false);
      expect(describedBy(getRole("button", "Save and send"))).toBe(
        "Save and send: Add an email.",
      );
      press(getRole("button", "Save and send"));
      expect(onPress).not.toHaveBeenCalled();
    });

    it("names the button of each reason, and says a shared one once", () => {
      const { container, rerender } = render(
        second({ blocked: "Add an email." }, { blocked: "Pick a site." }),
      );
      expect(describedBy(getRole("button", "Save changes"))).toBe(
        "Save changes: Pick a site.",
      );
      rerender(
        second({ blocked: "Pick a site." }, { blocked: "Pick a site." }),
      );
      expect(container.textContent?.match(/Pick a site/g)).toHaveLength(1);
      for (const name of ["Save changes", "Save and send"])
        expect(describedBy(getRole("button", name))).toBe("Pick a site.");
    });

    it("turns off without a spinner while the main save runs", () => {
      render(second({}, { busy: true }));
      expect(isOff("Save and send")).toBe(true);
      expect(isSpinning("Save and send")).toBe(false);
      expect(isSpinning("Save changes")).toBe(true);
    });

    it.each([true, false])("spins alone, with busy=%s on the bar", (busy) => {
      render(second({ busy: true }, { busy }));
      expect(isSpinning("Save and send")).toBe(true);
      expect(isSpinning("Save changes")).toBe(false);
      for (const name of ["Discard", "Save changes", "Save and send"])
        expect(isOff(name)).toBe(true);
    });

    it("can be disabled, and an empty reason does nothing", () => {
      const { rerender } = render(second({ disabled: true }));
      expect(isOff("Save and send")).toBe(true);
      rerender(second({ blocked: "" }));
      expect(isOff("Save and send")).toBe(false);
      expect(
        getRole("button", "Save and send").hasAttribute("aria-describedby"),
      ).toBe(false);
    });
  });

  it("turns both off while saving", () => {
    render(bar({ busy: true }));
    expect(isOff("Save changes")).toBe(true);
    expect(isOff("Discard")).toBe(true);
  });
});

describe("RecordShell", () => {
  const shell = (props: Partial<RecordShellProps>) =>
    app(<RecordShell title="Job 104" actions={[]} {...props} />);
  const save = { onSave: noop, onDiscard: noop };

  it("puts each slot in its place and what does not fit in the menu", async () => {
    render(
      shell({
        actions: [
          make("Finish", "footer", { tone: "primary" }),
          make("Skip", "footer"),
          make("Copy", "bar"),
          make("Delete", "menu", { tone: "danger" }),
          make("Print", "bar"),
          make("Share", "bar", { description: "Sends a link." }),
        ],
      }),
    );
    const names = [...document.querySelectorAll("button")].map((el) =>
      el.getAttribute("aria-label"),
    );
    expect(names).toEqual(["More actions", "Copy", "Print", "Skip", "Finish"]);
    press(getTestId("detail-more"));
    await wait();
    expect(menuItems()).toEqual(["Share", "---", "Delete"]);
    expect(describedBy(getRole("menuitem", "Share"))).toBe("Sends a link.");
  });

  it("swaps the footer for Save while there are edits", () => {
    const actions = [make("Finish", "footer")];
    const { rerender } = render(shell({ actions, save }));
    expect(queryTestId("record-save")).toBeNull();
    rerender(shell({ actions, save, dirty: true }));
    expect(queryRole("button", "Finish")).toBeUndefined();
    expect(queryTestId("record-save")).not.toBeNull();
    rerender(shell({ actions, dirty: true }));
    expect(queryRole("button", "Finish")).toBeDefined();
  });

  it("asks before an action drops edits", async () => {
    const copy = make("Copy", "bar");
    const print = make("Print", "bar", { keepsEdits: true });
    render(
      shell({
        actions: [copy, print],
        save,
        dirty: true,
        dirtyMessage: "The note is lost.",
      }),
    );
    const question = () => queryRole("alertdialog", "Discard your changes?");
    press(getRole("button", "Print"));
    await wait();
    expect(print.run).toHaveBeenCalledOnce();
    expect(question()).toBeUndefined();

    press(getRole("button", "Copy"));
    await wait();
    expect(question()?.textContent).toContain("The note is lost.");
    press(getRole("button", "Keep editing"));
    await wait(200);
    expect(question()).toBeUndefined();
    expect(copy.run).not.toHaveBeenCalled();

    press(getRole("button", "Copy"));
    await wait();
    press(getTestId("confirm-action"));
    await wait(200);
    expect(copy.run).toHaveBeenCalledOnce();
    expect(question()).toBeUndefined();
  });

  it("runs a slow action once and reports when it fails", async () => {
    const work = createDeferred();
    const onActionError = vi.fn();
    const send = make("Send", "bar", { run: vi.fn(() => work.promise) });
    render(shell({ actions: [send], onActionError }));
    press(getRole("button", "Send"));
    press(getRole("button", "Send"));
    expect(send.run).toHaveBeenCalledOnce();
    expect(isOff("Send")).toBe(true);
    await work.reject("Offline");
    expect(onActionError).toHaveBeenCalledExactlyOnceWith(new Error("Offline"));
    expect(isOff("Send")).toBe(false);
  });

  it.each(["bar", "menu"] as const)(
    "turns Save and Discard off while a %s action runs",
    async (place) => {
      const work = createDeferred();
      const onSave = vi.fn();
      const onDiscard = vi.fn();
      const send = make("Send", place, {
        keepsEdits: true,
        run: () => work.promise,
      });
      render(
        shell({ actions: [send], dirty: true, save: { onSave, onDiscard } }),
      );
      if (place === "menu") {
        press(getTestId("detail-more"));
        await wait();
        press(getRole("menuitem", "Send"));
      } else press(getRole("button", "Send"));
      expect(isOff("Save changes")).toBe(true);
      expect(isOff("Discard")).toBe(true);
      expect(getTestId("record-save").getAttribute("aria-busy")).toBe("false");
      press(getTestId("record-save"));
      press(getTestId("record-discard"));
      expect(onSave).not.toHaveBeenCalled();
      expect(onDiscard).not.toHaveBeenCalled();

      await work.resolve();
      press(getTestId("record-save"));
      press(getTestId("record-discard"));
      expect(onSave).toHaveBeenCalledOnce();
      expect(onDiscard).toHaveBeenCalledOnce();
    },
  );

  it("shows a summary with and without edits", () => {
    const { container, rerender } = render(shell({ save, summary: "$120" }));
    expect(container.textContent).toContain("$120");
    rerender(shell({ save, summary: "$120", dirty: true }));
    expect(container.textContent).toContain("$120");
    rerender(
      shell({
        save: { ...save, summary: "$90" },
        summary: "$120",
        dirty: true,
      }),
    );
    expect(container.textContent).toContain("$90");
    expect(container.textContent).not.toContain("$120");
  });

  it("turns the second save off, without a spinner, while an action runs", async () => {
    const work = createDeferred();
    const onPress = vi.fn();
    render(
      shell({
        actions: [
          make("Send", "bar", { keepsEdits: true, run: () => work.promise }),
        ],
        dirty: true,
        save: { ...save, secondarySave: { label: "Save and send", onPress } },
      }),
    );
    press(getRole("button", "Send"));
    const button = getTestId("record-save-secondary");
    expect(isOff("Save and send")).toBe(true);
    expect(button.getAttribute("aria-busy")).toBe("false");
    press(button);
    expect(onPress).not.toHaveBeenCalled();
    await work.resolve();
    press(button);
    expect(onPress).toHaveBeenCalledOnce();
  });

  it("runs no action while the second save runs", () => {
    const send = make("Send", "bar", { keepsEdits: true });
    render(
      shell({
        actions: [send],
        dirty: true,
        save: {
          ...save,
          secondarySave: { label: "Save and send", onPress: noop, busy: true },
        },
      }),
    );
    expect(isOff("Send")).toBe(true);
    expect(getTestId("record-save").getAttribute("aria-busy")).toBe("false");
  });

  it("keeps what the content holds when the bar goes away", () => {
    const Note = () => {
      const [note, setNote] = useState("");
      return <Input label="Note" value={note} onChangeText={setNote} />;
    };
    const children = <Note />;
    const { rerender } = render(
      shell({ actions: [make("Copy", "bar")], children }),
    );
    type(document.querySelector("input"), "Gate code 12");
    rerender(shell({ actions: [], children }));
    expect(document.querySelector("input")?.value).toBe("Gate code 12");
  });
});
