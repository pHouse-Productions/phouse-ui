// @vitest-environment happy-dom
import { act } from "react";
import { Animated, Platform } from "react-native";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  Button,
  createTheme,
  LoadMore,
  McpConnectionsPanel,
  OAuthConsentCard,
  SettingsGroup,
  SettingsRow,
  Skeleton,
  Switch,
  ThemeSelector,
  UIProvider,
  useTheme,
  type LoadMoreProps,
  type McpConnectionsPanelProps,
  type OAuthConsentCardProps,
  type OAuthScope,
  type ThemeProviderProps,
} from "../index";
import { createDeferred } from "../testing/deferred";
import {
  hermesMissing,
  removeGlobals,
  restoreGlobals,
} from "../testing/globals";
import {
  getRole,
  getTestId,
  queryRole,
  queryTestId,
  wait,
} from "../testing/queries";
import { press, render } from "../testing/render";

const scheme = vi.hoisted(() => ({ system: "light" }));
vi.mock("react-native", async (load) => ({
  ...(await load<object>()),
  useColorScheme: () => scheme.system,
}));
it("tells screen readers whether a toggle button is on", () => {
  const show = (on: boolean) => (
    <UIProvider>
      <Button aria-pressed={on}>Loaded</Button>
    </UIProvider>
  );
  const view = render(show(true));
  const state = () => getRole("button", "Loaded").getAttribute("aria-pressed");
  expect(state()).toBe("true");
  view.rerender(show(false));
  expect(state()).toBe("false");
});

afterEach(() => {
  scheme.system = "light";
  vi.restoreAllMocks();
});
const alerts = () =>
  [...document.querySelectorAll('[role="alert"]')].map(
    (element) => element.textContent,
  );

describe("appearance", () => {
  const Probe = () => {
    const { theme, presetName, appearance, setAppearance } = useTheme();
    return (
      <>
        <span id="theme">
          {[theme.name, presetName, theme.scheme, appearance].join(" ")}
        </span>
        <ThemeSelector
          value={appearance ?? "light"}
          onValueChange={setAppearance}
        />
      </>
    );
  };
  const show = (props: Partial<ThemeProviderProps>) => {
    const tree = () => (
      <UIProvider {...props}>
        <Probe />
      </UIProvider>
    );
    const view = render(tree());
    return () => view.rerender(tree());
  };
  const shown = () => document.getElementById("theme")?.textContent;

  it("changes nothing until an app asks for it", () => {
    scheme.system = "dark";
    show({ preset: "warmLight" });
    expect(shown()).toBe("warmLight warmLight light ");
  });

  it("follows the device, and stops when a person picks a side", () => {
    const update = show({ preset: "warmLight", defaultAppearance: "system" });
    expect(shown()).toBe("warmLight warmLight light system");
    scheme.system = "dark";
    update();
    expect(shown()).toBe("warmDark warmDark dark system");
    press(getRole("radio", "Light"));
    expect(shown()).toBe("warmLight warmLight light light");
  });

  it("reports the choice when the app owns it", () => {
    const onAppearanceChange = vi.fn();
    show({ appearance: "dark", onAppearanceChange });
    expect(shown()).toBe("executiveDark executiveDark dark dark");
    press(getRole("radio", "System"));
    expect(onAppearanceChange).toHaveBeenCalledExactlyOnceWith("system");
    expect(shown()).toContain("dark dark");
  });

  it("uses a custom theme's own other side, or keeps the theme", () => {
    const day = createTheme("warmLight", { name: "day" });
    const night = createTheme("warmDark", { name: "night" });
    show({ preset: day, alternatePreset: night, appearance: "dark" });
    expect(shown()).toBe("night  dark dark");
    document.getElementById("theme")?.remove();
    show({ preset: day, appearance: "dark" });
    expect(shown()).toBe("day  light dark");
  });
});

describe("SettingsRow", () => {
  it("shows a failed save under the row, beside a control of its own", () => {
    const onPress = vi.fn();
    const onValueChange = vi.fn();
    render(
      <UIProvider>
        <SettingsGroup title="Alerts" footer="Applies to every device.">
          <SettingsRow label="Language" value="English" onPress={onPress} />
          <SettingsRow
            label="Email"
            error="That was not saved."
            accessory={
              <Switch
                hideLabel
                label="Email alerts"
                value={false}
                onValueChange={onValueChange}
              />
            }
          />
          {false}
        </SettingsGroup>
      </UIProvider>,
    );
    press(getRole("button", "Language, English"));
    expect(onPress).toHaveBeenCalledOnce();
    press(getRole("switch", "Email alerts"));
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith(true);
    expect(document.body.textContent).not.toContain("Email alerts");
    expect(alerts()).toEqual(["That was not saved."]);
  });

  it("renders a real link on web when href is passed, preserving modified and middle clicks", () => {
    const onPress = vi.fn();
    render(
      <UIProvider>
        <SettingsGroup title="Related">
          <SettingsRow
            label="Bookings"
            value="12"
            href="/clinics/c1/bookings"
            onPress={onPress}
            testID="rel-row"
          />
          <SettingsRow
            label="Direct link"
            href="/clinics/c1/direct"
            testID="href-only-row"
          />
          <SettingsRow
            label="Locked link"
            href="/clinics/c1/locked"
            disabled
            testID="disabled-row"
          />
          <SettingsRow
            label="Locked link with press"
            href="/clinics/c1/locked-press"
            onPress={onPress}
            disabled
            testID="disabled-both-row"
          />
        </SettingsGroup>
      </UIProvider>,
    );

    const link = getRole("link", "Bookings, 12");
    expect(link.tagName).toBe("A");
    expect(link.getAttribute("href")).toBe("/clinics/c1/bookings");

    // Plain left-click intercepts for SPA routing
    const leftClick = new MouseEvent("click", {
      bubbles: true,
      cancelable: true,
      button: 0,
    });
    act(() => {
      link.dispatchEvent(leftClick);
    });
    expect(leftClick.defaultPrevented).toBe(true);
    expect(onPress).toHaveBeenCalledOnce();

    // href without onPress renders a real link and leaves plain clicks to the browser
    const hrefOnly = getRole("link", "Direct link");
    expect(hrefOnly.tagName).toBe("A");
    expect(hrefOnly.getAttribute("href")).toBe("/clinics/c1/direct");
    expect(hrefOnly.querySelector("svg")).not.toBeNull();
    const directClick = new MouseEvent("click", {
      bubbles: true,
      cancelable: true,
      button: 0,
    });
    act(() => {
      hrefOnly.dispatchEvent(directClick);
    });
    expect(directClick.defaultPrevented).toBe(false);

    // Modified, middle, and right clicks leave navigation to the browser
    onPress.mockClear();
    for (const init of [
      { ctrlKey: true },
      { metaKey: true },
      { shiftKey: true },
      { button: 1 },
      { button: 2 },
    ]) {
      const event = new MouseEvent("click", {
        bubbles: true,
        cancelable: true,
        ...init,
      });
      act(() => {
        link.dispatchEvent(event);
      });
      expect(event.defaultPrevented).toBe(false);
    }
    expect(onPress).not.toHaveBeenCalled();

    // Disabled row with href only exposes disabled link semantics and no live anchor
    const disabledRow = getTestId("disabled-row");
    expect(disabledRow.tagName).not.toBe("A");
    expect(disabledRow.getAttribute("href")).toBeNull();
    expect(disabledRow.getAttribute("role")).toBe("link");
    expect(disabledRow.getAttribute("aria-label")).toBe("Locked link");
    expect(disabledRow.getAttribute("aria-disabled")).toBe("true");

    // Disabled row with both href and onPress suppresses link and press handler
    const disabledBoth = getTestId("disabled-both-row");
    expect(disabledBoth.tagName).not.toBe("A");
    expect(disabledBoth.getAttribute("href")).toBeNull();
    expect(disabledBoth.getAttribute("role")).toBe("link");
    expect(disabledBoth.getAttribute("aria-label")).toBe(
      "Locked link with press",
    );
    expect(disabledBoth.getAttribute("aria-disabled")).toBe("true");
    press(disabledBoth);
    expect(onPress).not.toHaveBeenCalled();
  });

  it("preserves Pressable button behavior on native even when href is passed", () => {
    Platform.OS = "ios";
    const onPress = vi.fn();
    render(
      <UIProvider>
        <SettingsGroup title="Related">
          <SettingsRow
            label="Bookings"
            href="/clinics/c1/bookings"
            onPress={onPress}
            testID="native-row"
          />
        </SettingsGroup>
      </UIProvider>,
    );
    const button = getRole("button", "Bookings");
    expect(button.getAttribute("href")).toBeNull();
    press(button);
    expect(onPress).toHaveBeenCalledOnce();
    Platform.OS = "web";
  });
});

describe("Skeleton", () => {
  it("pulses, and stops when it goes away", () => {
    const stop = vi.fn();
    const loop = vi
      .spyOn(Animated, "loop")
      .mockReturnValue({ start: vi.fn(), stop, reset: vi.fn() });
    const view = render(
      <UIProvider>
        <Skeleton variant="text" lines={4} testID="bones" />
      </UIProvider>,
    );
    expect(loop).toHaveBeenCalledOnce();
    expect(getTestId("bones").querySelectorAll("div > div > div")).toHaveLength(
      4,
    );
    view.rerender(null);
    expect(stop).toHaveBeenCalledOnce();
  });

  it("holds still when motion is off", async () => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    vi.spyOn(query, "matches", "get").mockReturnValue(true);
    vi.spyOn(window, "matchMedia").mockReturnValue(query);
    const loop = vi.spyOn(Animated, "loop");
    render(
      <UIProvider>
        <Skeleton variant="card" aria-label="Loading jobs" />
      </UIProvider>,
    );
    await wait();
    expect(loop).not.toHaveBeenCalled();
    expect(getRole("status", "Loading jobs")).toBeDefined();
  });
});

describe("LoadMore", () => {
  const show = (props: Partial<LoadMoreProps>) =>
    render(
      <UIProvider>
        <LoadMore
          loadedCount={20}
          totalCount={1204}
          hasMore
          onLoadMore={() => undefined}
          {...props}
        />
      </UIProvider>,
    );

  it("asks for one page at a time", async () => {
    const page = createDeferred();
    const onLoadMore = vi.fn(() => page.promise);
    show({ onLoadMore });
    expect(getTestId("load-more").textContent).toContain("Showing 20 of 1,204");
    act(() => {
      getTestId("load-more-button").click();
      getTestId("load-more-button").click();
    });
    expect(onLoadMore).toHaveBeenCalledOnce();
    await page.reject("Offline");
    press(getTestId("load-more-button"));
    expect(onLoadMore).toHaveBeenCalledTimes(2);
  });

  it("ignores presses while a page loads", () => {
    const onLoadMore = vi.fn();
    show({ onLoadMore, loading: true });
    press(getTestId("load-more-button"));
    expect(onLoadMore).not.toHaveBeenCalled();
  });

  it("offers a retry, unless trying again cannot help", () => {
    const onRetry = vi.fn();
    show({ error: new Error("Offline"), onRetry });
    press(getTestId("load-more-retry"));
    expect(onRetry).toHaveBeenCalledOnce();
  });

  it("hides the retry when told to", () => {
    show({ error: "No access", hideRetry: true });
    expect(alerts()[0]).toContain("No access");
    expect(queryTestId("load-more-retry")).toBeNull();
    expect(queryTestId("load-more-button")).toBeNull();
  });
});

describe("McpConnectionsPanel", () => {
  const url = "https://api.example.com/mcp";
  const claude = { id: "c", name: "Claude", scopes: ["jobs:read"] };
  const show = (props: Partial<McpConnectionsPanelProps> = {}) =>
    render(
      <UIProvider>
        <McpConnectionsPanel
          endpointUrl={url}
          status="connected"
          clients={[claude]}
          {...props}
        />
      </UIProvider>,
    );
  const copy = async () => {
    press(getTestId("mcp-copy"));
    await wait();
  };

  it("copies the address and says so", async () => {
    const writeText = vi.fn(async () => undefined);
    vi.stubGlobal("navigator", { clipboard: { writeText } });
    show();
    await copy();
    expect(writeText).toHaveBeenCalledExactlyOnceWith(url);
    expect(getTestId("mcp-copy").textContent).toBe("Copied");
  });

  it.each([
    [
      "blocked",
      { clipboard: { writeText: () => Promise.reject(new Error()) } },
    ],
    ["missing", {}],
  ])("explains a %s clipboard", async (_, navigator) => {
    vi.stubGlobal("navigator", navigator);
    show();
    await copy();
    expect(getTestId("mcp-panel").textContent).toContain("copy it yourself");
  });

  it.each(["ios", "android", "web"] as const)(
    "copies through your own function on %s without browser globals",
    async (os) => {
      Platform.OS = os;
      removeGlobals(...hermesMissing);
      const onCopy = vi.fn();
      const view = show({ onCopy });
      await copy();
      expect(onCopy).toHaveBeenCalledExactlyOnceWith(url, { copied: false });
      expect(getTestId("mcp-copy").textContent).toBe("Copied");
      view.rerender(null);
      show({ onCopy: () => false });
      await copy();
      expect(getTestId("mcp-panel").textContent).toContain("copy it yourself");
      restoreGlobals();
    },
  );

  it("revokes only after a person confirms, and stays open when it fails", async () => {
    const onRevoke = vi
      .fn<() => Promise<void>>()
      .mockRejectedValueOnce(new Error("Offline"))
      .mockResolvedValueOnce(undefined);
    show({ onRevoke });
    press(getTestId("mcp-revoke-c"));
    expect(onRevoke).not.toHaveBeenCalled();
    press(getTestId("confirm-action"));
    await wait();
    expect(alerts()).toHaveLength(1);
    press(getTestId("confirm-action"));
    await wait(200);
    expect(onRevoke).toHaveBeenCalledTimes(2);
    expect(queryTestId("confirm-action")).toBeNull();
  });

  it("shows an empty list and a failed one", () => {
    show({ clients: [] });
    expect(getTestId("mcp-panel").textContent).toContain("No apps connected");
  });
  it("retries a failed list", () => {
    const onRetry = vi.fn();
    show({ clients: [], error: "Offline", onRetry });
    expect(getTestId("mcp-panel").textContent).not.toContain("No apps");
    press(getTestId("mcp-retry"));
    expect(onRetry).toHaveBeenCalledOnce();
  });
});

describe("OAuthConsentCard", () => {
  const read: OAuthScope = { id: "r", label: "See jobs", access: "read" };
  const write: OAuthScope = { id: "w", label: "Edit jobs", access: "write" };
  const remove: OAuthScope = {
    id: "d",
    label: "Delete jobs",
    access: "destructive",
  };
  const show = (props: Partial<OAuthConsentCardProps>) =>
    render(
      <UIProvider>
        <OAuthConsentCard
          client={{ name: "Claude", redirectHost: "claude.ai" }}
          scopes={[read]}
          account={{ email: "sam@example.com" }}
          onApprove={() => undefined}
          onDeny={() => undefined}
          {...props}
        />
      </UIProvider>,
    );

  it("shows the address and marks what can change or delete things", () => {
    show({ scopes: [read, write, remove] });
    expect(getTestId("oauth-redirect-host").textContent).toBe("claude.ai");
    expect(
      [...document.querySelectorAll('[role="listitem"]')].map(
        (row) => row.textContent,
      ),
    ).toEqual(["Delete jobsCan delete", "Edit jobsCan change", "See jobsRead"]);
  });

  it("sends one decision, however fast someone presses", async () => {
    const approving = createDeferred();
    const onApprove = vi.fn(() => approving.promise);
    const onDeny = vi.fn();
    show({ onApprove, onDeny });
    act(() => {
      getTestId("oauth-approve").click();
      getTestId("oauth-approve").click();
      getTestId("oauth-deny").click();
    });
    await approving.resolve();
    press(getTestId("oauth-deny"));
    await wait();
    expect(onApprove).toHaveBeenCalledOnce();
    expect(onDeny).not.toHaveBeenCalled();
  });

  it.each([
    ["destructive", [write], false],
    ["destructive", [remove], true],
    ["elevated", [write], true],
    ["elevated", [read], false],
    ["never", [remove], false],
  ] as const)(
    "with confirmFor %s, case %#",
    async (confirmFor, scopes, asks) => {
      const onApprove = vi.fn();
      show({ onApprove, scopes, confirmFor });
      press(getTestId("oauth-approve"));
      await wait();
      expect(onApprove).toHaveBeenCalledTimes(asks ? 0 : 1);
      if (!asks) return;
      press(getTestId("confirm-action"));
      await wait();
      expect(onApprove).toHaveBeenCalledOnce();
    },
  );

  it("shows why it failed and lets someone try again", async () => {
    const onApprove = vi.fn(async () => {
      throw new Error("Session ended");
    });
    show({ onApprove });
    press(getTestId("oauth-approve"));
    await wait();
    expect(alerts()).toEqual(["Session ended"]);
    press(getTestId("oauth-approve"));
    await wait();
    expect(onApprove).toHaveBeenCalledTimes(2);
    expect(queryRole("alertdialog", "x")).toBeUndefined();
  });
});
