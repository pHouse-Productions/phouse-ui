// @vitest-environment happy-dom
import { StrictMode, type ReactNode } from "react";
import { Platform } from "react-native";
import { SafeAreaInsetsContext } from "react-native-safe-area-context";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  AppShell,
  AppShellMenuButton,
  AuthScreen,
  Button,
  Dialog,
  FilterBar,
  KeyboardSafeView,
  RecordTable,
  ScreenHeader,
  Text,
  TextArea,
  UIProvider,
  useAppShell,
  useFilterBar,
  useTableDisplay,
  type FilterFacet,
  type RecordColumn,
} from "../index";
import { hermesMissing, removeGlobals } from "../testing/globals";
import { getRole, getTestId, queryTestId, wait } from "../testing/queries";
import { press, render, setWindowWidth } from "../testing/render";

// React Native Web has no keyboard size and no back button.
vi.mock("react-native", async (load) => ({
  ...(await load<object>()),
  BackHandler: {
    addEventListener: () => ({ remove: () => undefined }),
  },
  Keyboard: {
    metrics: () => undefined,
    addListener: () => ({ remove: () => undefined }),
    dismiss: () => undefined,
  },
}));
// Plays an iPhone with a Home Indicator.
vi.mock("../platform/web", async (load) => ({
  ...(await load<object>()),
  isWeb: false,
  isIos: true,
  webProps: () => ({}),
  webStyle: () => ({}),
}));
// Tests pick web files first. The host for native overlays is another file.
vi.mock("../platform/PortalProvider", () =>
  vi.importActual("../platform/PortalProvider.tsx"),
);

type Job = { id: string };
const rows: Job[] = [{ id: "J-1" }, { id: "J-2" }];
const columns: RecordColumn<Job>[] = [
  { key: "id", header: "Id", value: (job) => job.id },
  { key: "site", header: "Site", value: () => "Mill" },
];
const facets: FilterFacet<Job>[] = [
  {
    key: "id",
    label: "Id",
    multiple: true,
    options: [{ value: "J-1", label: "J-1" }],
    value: (job) => job.id,
  },
  {
    key: "due",
    label: "Due",
    type: "dateRange",
    today: "2026-03-12",
    value: () => null,
  },
];
const insets = { top: 47, right: 0, bottom: 34, left: 0 };
const Table = () => {
  const filters = useFilterBar<Job>({ facets });
  const display = useTableDisplay({ columns, storageKey: "native" });
  return (
    <>
      <FilterBar filters={filters} />
      <RecordTable
        aria-label="Jobs"
        rows={rows}
        columns={columns}
        getRowId={(job) => job.id}
        filterState={filters}
        display={display}
        selectable
        onRefresh={() => undefined}
        bulkActions={[{ id: "done", label: "Done", onPress: vi.fn() }]}
      />
    </>
  );
};
const mount = (node: ReactNode) =>
  render(
    <SafeAreaInsetsContext.Provider value={insets}>
      <UIProvider>{node}</UIProvider>
    </SafeAreaInsetsContext.Provider>,
  );
/** The nearest box around the bar that is pinned to an edge. */
const pinned = () => {
  let box: HTMLElement | null = getTestId("bulk-bar");
  while (box && getComputedStyle(box).position !== "absolute")
    box = box.parentElement;
  return box;
};

describe("the bulk bar on an iPhone", () => {
  beforeEach(() => {
    Platform.OS = "ios";
    setWindowWidth(390);
  });

  it("floats outside the scrolling list, right after the first tick", async () => {
    mount(
      <KeyboardSafeView>
        <Table />
      </KeyboardSafeView>,
    );
    expect(queryTestId("bulk-bar")).toBeNull();
    press(getTestId("select-row"));
    await wait();
    const bar = pinned();
    expect(bar && getComputedStyle(bar).bottom).toBe("12px");
    // Inside the list it would scroll away, which is what hid it before.
    expect(bar?.contains(getTestId("record-cards"))).toBe(false);
    let parent = bar?.parentElement;
    while (parent) {
      expect(parent.contains(getTestId("record-cards"))).toBe(
        parent.contains(getTestId("filter-toolbar")),
      );
      expect(getComputedStyle(parent).overflowY).not.toBe("auto");
      parent = parent.parentElement;
    }
    expect(getTestId("bulk-count").textContent).toBe("1 selected");
  });

  it("stays above the Home Indicator without a safe view", async () => {
    mount(<Table />);
    press(getTestId("select-row"));
    await wait();
    const bar = pinned();
    expect(bar && getComputedStyle(bar).bottom).toBe("46px");
  });

  it("leaves with the last tick", async () => {
    mount(<Table />);
    press(getTestId("select-row"));
    await wait();
    press(getTestId("bulk-clear"));
    await wait(400);
    expect(queryTestId("bulk-bar")).toBeNull();
  });
});

describe("filters on Apple devices", () => {
  beforeEach(() => {
    Platform.OS = "ios";
  });

  it("opens every filter in the phone sheet", async () => {
    setWindowWidth(390);
    mount(<Table />);
    press(getTestId("filter-tray-open"));
    await wait();
    press(getTestId("filter-row-due"));
    await wait();
    press(getRole("button", "Last 7 days"));
    press(getTestId("filter-tray-back"));
    await wait();
    press(getTestId("filter-row-id"));
    await wait();
    press(getRole("option", "J-1"));
    expect(getTestId("filter-tray-open").textContent).toBe("2");
  });

  it("opens a date chip on an iPad", async () => {
    setWindowWidth(1180);
    mount(<Table />);
    press(getTestId("filter-due"));
    await wait();
    press(getRole("button", "Last 7 days"));
    expect(getTestId("filter-due").textContent).toBe("Due: Last 7 days");
  });
});

describe("without the names Hermes lacks", () => {
  it("draws the list, its sheet and the bulk bar", async () => {
    Platform.OS = "ios";
    setWindowWidth(390);
    removeGlobals(...hermesMissing, "localStorage", "ResizeObserver");
    mount(
      <KeyboardSafeView onRefresh={() => undefined}>
        <Table />
      </KeyboardSafeView>,
    );
    press(getTestId("select-row"));
    await wait();
    expect(queryTestId("bulk-bar")).not.toBeNull();
    press(getTestId("record-sort"));
    await wait();
    expect(queryTestId("filter-row-sort")).not.toBeNull();
  });
});

describe("a button inside a row on a phone", () => {
  // A disabled Pressable is no responder there, so the row behind it would open.
  it("takes the touch while it is off, and does nothing with it", () => {
    const onPress = vi.fn();
    mount(
      <Button disabled stopPropagation onPress={onPress} testID="row-button">
        Archive
      </Button>,
    );
    const button = getTestId("row-button");
    expect(button.hasAttribute("disabled")).toBe(false);
    press(button);
    expect(onPress).not.toHaveBeenCalled();
  });
});

describe("version 0.1.2 on a phone", () => {
  beforeEach(() => {
    Platform.OS = "ios";
    setWindowWidth(390);
    removeGlobals(...hermesMissing, "localStorage", "ResizeObserver");
  });

  it("has no links, only presses", () => {
    const onRowPress = vi.fn();
    const goHome = vi.fn();
    mount(
      <StrictMode>
        <ScreenHeader
          title="Jobs"
          breadcrumbs={[
            { label: "Home", href: "/", onPress: goHome },
            { label: "Web only", href: "/web" },
          ]}
        />
        <RecordTable
          aria-label="Jobs"
          rows={rows}
          columns={columns}
          getRowId={(job) => job.id}
          getRowHref={(job) => `/jobs/${job.id}`}
          getRowLabel={(job) => `Open ${job.id}`}
          getRowDepth={() => 1}
          onRowPress={onRowPress}
          summaryRow={{ id: "2 jobs" }}
          pageSize={1}
        />
      </StrictMode>,
    );
    expect(document.querySelector("a, [href]")).toBeNull();
    press(getRole("button", "Open J-1"));
    expect(onRowPress).toHaveBeenCalledExactlyOnceWith(rows[0]);
    press(getRole("button", "Home"));
    expect(goHome).toHaveBeenCalledTimes(1);
    expect(getTestId("record-totals").textContent).toBe("2 jobs");
    expect(getTestId("record-summary").textContent).toBe(
      "Showing 1 of 2 records",
    );
  });

  it("closes the drawer from inside it", async () => {
    // Native overlays draw at the root, where the shell's context does not reach.
    const CloseMenu = () => {
      const { closeDrawer } = useAppShell();
      return (
        <Text onPress={closeDrawer} testID="close-from-inside">
          Close
        </Text>
      );
    };
    mount(
      <AppShell
        sections={[]}
        hideTopBar
        chromeDataSet={{ print: "hide" }}
        topSlot={<CloseMenu />}
      >
        <ScreenHeader title="Jobs" leading={<AppShellMenuButton />} />
      </AppShell>,
    );
    press(getTestId("app-shell-menu"));
    await wait();
    expect(document.querySelector("[data-print]")).toBeNull();
    press(getTestId("close-from-inside"));
    await wait(400);
    expect(queryTestId("app-shell-drawer")).toBeNull();
  });

  it("covers the screen with a full dialog, inside the safe areas", async () => {
    mount(
      <Dialog
        visible
        onClose={vi.fn()}
        title="Edit"
        size="full"
        footer={<Text>Save</Text>}
      >
        <TextArea
          label="Notes"
          value="One line"
          onChangeText={vi.fn()}
          autoGrow
          maxAutoGrowHeight={200}
          testID="notes"
        />
      </Dialog>,
    );
    await wait();
    const { style } = getRole("dialog", "Edit");
    expect([style.paddingTop, style.paddingBottom]).toEqual(["47px", "34px"]);
    // The phone sizes the field itself, up to the limit.
    expect(getTestId("notes").style.height).toBe("");
    expect(getTestId("notes").style.maxHeight).toBe("198px");
  });

  it("keeps the phone's own email hint", () => {
    mount(
      <AuthScreen
        brand={{ title: "Hi" }}
        onSendCode={vi.fn()}
        onVerify={vi.fn()}
        passkeyAutofill
      />,
    );
    expect(getTestId("auth-email").getAttribute("autocomplete")).toBe("email");
  });
});
