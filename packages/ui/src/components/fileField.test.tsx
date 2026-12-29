// @vitest-environment happy-dom
import { act, useState } from "react";
import { Platform } from "react-native";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  FileField,
  UIProvider,
  type FileFieldItem,
  type FileFieldProps,
  type PickedFile,
} from "../index";
import { createDeferred } from "../testing/deferred";
import {
  hermesMissing,
  removeGlobals,
  restoreGlobals,
} from "../testing/globals";
import { getTestId, queryTestId, wait } from "../testing/queries";
import { press, render } from "../testing/render";
import { formatFileSize, isAccepted } from "./fileFieldModel";

type Item = FileFieldItem<string, string>;
type Props = FileFieldProps<string, string>;
type Server = ReturnType<typeof createServer>;

/** An upload or a read that the test answers itself, in any order. */
const createServer = () => {
  const calls: { name: string; signal: AbortSignal; deferred: Deferred }[] = [];
  type Deferred = ReturnType<typeof createDeferred<string>>;
  const run = (name: string, signal: AbortSignal) => {
    const deferred = createDeferred<string>();
    calls.push({ name, signal, deferred });
    return deferred.promise;
  };
  const at = (index: number) => {
    const call = calls.at(index);
    if (!call) throw new Error("There was no such call.");
    return call;
  };
  return { run, calls, at };
};

let uploads: Server;
let reads: Server;
const onBusy = vi.fn<(isBusy: boolean) => void>();
const latest: {
  items: readonly Item[];
  set: (items: readonly Item[]) => void;
} = { items: [], set: () => undefined };
beforeEach(() => {
  uploads = createServer();
  reads = createServer();
  onBusy.mockClear();
});

const Form = ({
  initial = [],
  ...props
}: Partial<Props> & { initial?: Item[] }) => {
  const [items, setItems] = useState<readonly Item[]>(initial);
  latest.items = items;
  latest.set = setItems;
  return (
    <UIProvider>
      <FileField<string, string>
        label="Quote"
        value={items}
        onValueChange={setItems}
        upload={(file, { signal }) => uploads.run(file.name, signal)}
        read={(url, { signal }) => reads.run(url, signal)}
        onBusy={onBusy}
        {...props}
      />
    </UIProvider>
  );
};
const show = (props: Parameters<typeof Form>[0] = {}) =>
  render(<Form {...props} />);
/** Picks through the browser's own file input. */
const pick = (...files: File[]) =>
  act(() => {
    const input = getTestId("file-field-input");
    Object.defineProperty(input, "files", { value: files, configurable: true });
    input.dispatchEvent(new Event("change", { bubbles: true }));
  });
const pdf = (name: string) =>
  new File(["x"], name, { type: "application/pdf" });
const statuses = () => latest.items.map(({ name, status }) => [name, status]);
const drag = (type: string, files: File[] = [], types = ["Files"]) => {
  const event = new Event(type, { bubbles: true, cancelable: true });
  Object.assign(event, { dataTransfer: { types, files, dropEffect: "none" } });
  act(() => {
    getTestId("file-field").dispatchEvent(event);
  });
  return event;
};

describe("file rules", () => {
  it("reads an accept list", () => {
    const file = { name: "Scan.PDF", mimeType: "application/pdf" };
    expect(isAccepted(file, undefined)).toBe(true);
    expect(isAccepted(file, ".pdf, image/*")).toBe(true);
    expect(isAccepted(file, "application/pdf")).toBe(true);
    expect(isAccepted(file, "image/*")).toBe(false);
    expect(isAccepted({ name: "photo" }, "image/*")).toBe(true);
  });
  it("writes sizes for people", () => {
    expect([12, 1200, 2_450_000].map(formatFileSize)).toEqual([
      "12 B",
      "1.2 KB",
      "2.5 MB",
    ]);
  });
});

describe("FileField", () => {
  it("uploads, then reads, and reports when it is busy", async () => {
    show();
    pick(pdf("a.pdf"));
    expect(statuses()).toEqual([["a.pdf", "uploading"]]);
    expect(onBusy.mock.calls).toEqual([[true]]);
    await uploads.at(0).deferred.resolve("url-a");
    expect(statuses()).toEqual([["a.pdf", "reading"]]);
    expect(document.body.textContent).toContain("AI is reading");
    expect(onBusy.mock.calls).toEqual([[true]]);
    await reads.at(0).deferred.resolve("text");
    expect(latest.items[0]).toMatchObject({
      status: "ready",
      uploaded: "url-a",
      read: "text",
    });
    expect(onBusy.mock.calls).toEqual([[true], [false]]);
  });

  it("stops at uploaded without a reader", async () => {
    show({ read: undefined });
    pick(pdf("a.pdf"));
    await uploads.at(0).deferred.resolve("url-a");
    expect(statuses()).toEqual([["a.pdf", "uploaded"]]);
  });

  it("tries a failed upload again", async () => {
    show();
    pick(pdf("a.pdf"));
    await uploads.at(0).deferred.reject("Too slow");
    expect(document.querySelector('[role="alert"]')?.textContent).toContain(
      "Too slow",
    );
    press(getTestId("retry-upload"));
    await uploads.at(1).deferred.resolve("url-a");
    expect(statuses()).toEqual([["a.pdf", "reading"]]);
  });

  it("keeps the file when reading fails, and reads it again without a new upload", async () => {
    show();
    pick(pdf("a.pdf"));
    await uploads.at(0).deferred.resolve("url-a");
    await reads.at(0).deferred.reject("Blurry");
    expect(latest.items[0]).toMatchObject({
      status: "readFailed",
      uploaded: "url-a",
      error: "Blurry",
    });
    expect(onBusy).toHaveBeenLastCalledWith(false);
    press(getTestId("retry-read"));
    expect(onBusy).toHaveBeenLastCalledWith(true);
    await reads.at(1).deferred.resolve("text");
    expect(latest.items[0]).toMatchObject({ status: "ready", read: "text" });
    expect(latest.items[0]?.error).toBeUndefined();
    expect(uploads.calls).toHaveLength(1);
  });

  it("reads again after an upload that returned nothing", async () => {
    show({ upload: vi.fn().mockResolvedValue(undefined) });
    pick(pdf("a.pdf"));
    await wait();
    await reads.at(0).deferred.reject("Blurry");
    press(getTestId("retry-read"));
    expect(reads.calls).toHaveLength(2);
  });

  it("ignores a late upload after a newer pick", async () => {
    show();
    pick(pdf("old.pdf"));
    pick(pdf("new.pdf"));
    expect(uploads.at(0).signal.aborted).toBe(true);
    await uploads.at(1).deferred.resolve("url-new");
    await uploads.at(0).deferred.resolve("url-old");
    expect(latest.items).toHaveLength(1);
    expect(latest.items[0]).toMatchObject({
      name: "new.pdf",
      uploaded: "url-new",
    });
    expect(reads.calls.map(({ name }) => name)).toEqual(["url-new"]);
  });

  it("ignores a late read after the file was removed", async () => {
    show();
    pick(pdf("a.pdf"));
    await uploads.at(0).deferred.resolve("url-a");
    press(getTestId("remove-file"));
    expect(latest.items).toEqual([]);
    expect(onBusy).toHaveBeenLastCalledWith(false);
    await reads.at(0).deferred.resolve("text");
    expect(latest.items).toEqual([]);
  });

  it("stops work for files the form took out, such as after a reset", async () => {
    show();
    pick(pdf("a.pdf"));
    act(() => latest.set([]));
    expect(uploads.at(0).signal.aborted).toBe(true);
    await uploads.at(0).deferred.resolve("url-a");
    expect(latest.items).toEqual([]);
    expect(reads.calls).toHaveLength(0);
  });

  it("counts two files that finish together", async () => {
    show({ multiple: true, read: undefined });
    pick(pdf("a.pdf"), pdf("b.pdf"));
    await act(async () => {
      uploads.at(0).deferred.resolveNow("url-a");
      uploads.at(1).deferred.resolveNow("url-b");
      await new Promise((done) => setTimeout(done, 5));
    });
    expect(latest.items.map(({ uploaded }) => uploaded)).toEqual([
      "url-a",
      "url-b",
    ]);
    expect(onBusy.mock.calls).toEqual([[true], [false]]);
  });

  it("frees the form when the field goes away mid-upload", () => {
    const view = show();
    pick(pdf("a.pdf"));
    view.rerender(null);
    expect(uploads.at(0).signal.aborted).toBe(true);
    expect(onBusy).toHaveBeenLastCalledWith(false);
  });

  it("offers a retry for an upload nobody is doing any more", () => {
    show({
      initial: [
        {
          id: "a",
          name: "a.pdf",
          status: "uploading",
          source: { name: "a.pdf" },
        },
      ],
    });
    expect(statuses()).toEqual([["a.pdf", "uploadFailed"]]);
    expect(queryTestId("retry-upload")).not.toBeNull();
  });

  it("leaves out files of the wrong type and past the limit", () => {
    show({ multiple: true, maxFiles: 2, accept: ".pdf" });
    pick(pdf("a.pdf"), new File(["x"], "b.exe"), pdf("c.pdf"), pdf("d.pdf"));
    expect(latest.items.map(({ name }) => name)).toEqual(["a.pdf", "c.pdf"]);
    expect(document.querySelector('[role="alert"]')?.textContent).toBe(
      "1 file left out, because the type is not accepted. 1 file left out. You can add up to 2.",
    );
  });

  it("gives picture addresses back on removal and when it goes away", () => {
    const create = vi
      .spyOn(URL, "createObjectURL")
      .mockReturnValueOnce("blob:1")
      .mockReturnValueOnce("blob:2");
    const revoke = vi.spyOn(URL, "revokeObjectURL").mockReturnValue(undefined);
    const view = show({ multiple: true });
    const photo = (name: string) =>
      new File(["x"], name, { type: "image/png" });
    pick(photo("a.png"), photo("b.png"));
    expect(create).toHaveBeenCalledTimes(2);
    press(document.querySelector('[data-testid="remove-file"]'));
    expect(revoke.mock.calls).toEqual([["blob:1"]]);
    view.rerender(null);
    expect(revoke.mock.calls).toEqual([["blob:1"], ["blob:2"]]);
    vi.restoreAllMocks();
  });

  it("lights up under dragged files and uploads what is dropped", () => {
    show();
    const label = () => getTestId("file-field").getAttribute("aria-label");
    drag("dragenter", [], ["text/plain"]);
    expect(label()).not.toContain("Let go");
    drag("dragenter");
    drag("dragenter"); // A child inside the box.
    drag("dragleave");
    expect(label()).toContain("Let go to add");
    expect(drag("dragover").defaultPrevented).toBe(true);
    expect(drag("drop", [pdf("a.pdf")]).defaultPrevented).toBe(true);
    expect(label()).not.toContain("Let go");
    expect(statuses()).toEqual([["a.pdf", "uploading"]]);
  });

  it("takes no dropped file while it is off, and keeps the page open", () => {
    show({ disabled: true });
    expect(drag("drop", [pdf("a.pdf")]).defaultPrevented).toBe(true);
    expect(latest.items).toEqual([]);
  });

  it("opens an injected picker once, and accepts that nothing was picked", async () => {
    const picking = createDeferred<PickedFile[] | null>();
    const onPickFiles = vi.fn(() => picking.promise);
    show({ onPickFiles, accept: ".pdf", multiple: true, maxFiles: 3 });
    act(() => {
      getTestId("file-field").click();
      getTestId("file-field").click();
    });
    expect(onPickFiles).toHaveBeenCalledExactlyOnceWith({
      accept: ".pdf",
      multiple: true,
      room: 3,
    });
    await picking.resolve(null);
    expect(latest.items).toEqual([]);
  });

  it.each(["ios", "android", "web"] as const)(
    "picks, reads and removes on %s without browser globals",
    async (os) => {
      Platform.OS = os;
      const photo = { name: "a.jpg", mimeType: "image/jpeg", uri: "file:///a" };
      removeGlobals(...hermesMissing);
      const view = show({ onPickFiles: async () => [photo] });
      press(getTestId("file-field"));
      await wait();
      expect(statuses()).toEqual([["a.jpg", "uploading"]]);
      await uploads.at(0).deferred.resolve("url-a");
      await reads.at(0).deferred.reject("Blurry");
      press(getTestId("retry-read"));
      await reads.at(1).deferred.resolve("text");
      expect(statuses()).toEqual([["a.jpg", "ready"]]);
      press(getTestId("remove-file"));
      expect(latest.items).toEqual([]);
      view.rerender(null);
      restoreGlobals();
    },
  );
});
