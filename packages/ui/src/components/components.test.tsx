// @vitest-environment happy-dom
import X from "lucide-react-native/icons/x";
import { act, useRef, type ReactNode } from "react";
import { View, type ViewInstance, type ViewStyle } from "react-native";
import { SafeAreaInsetsContext } from "react-native-safe-area-context";
import { describe, expect, it, vi } from "vitest";
import { z } from "zod";
import * as ui from "../index";
import { KeyboardToolbarBar } from "../keyboard/KeyboardToolbar";
import { press, pressKey, render } from "../testing/render";

const noop = () => {};
const never = () => {
  throw new Error("Not found");
};
const byTestId = (id: string) =>
  document.querySelector(`[data-testid="${id}"]`) ?? never();
const byRole = (role: string, name: string) =>
  [...document.querySelectorAll(`[role="${role}"]`)].find(
    (element) =>
      (element.getAttribute("aria-label") ?? element.textContent) === name,
  );
const mount = (node: ReactNode, theme?: ui.Theme) =>
  render(<ui.UIProvider preset={theme}>{node}</ui.UIProvider>);

/** True when some element's computed `z-index` is this marker. */
const hasMarker = (value: number) =>
  [...document.querySelectorAll("*")].some(
    (element) => getComputedStyle(element).zIndex === String(value),
  );

const panel = { visible: true, onClose: noop, title: "Panel" };
const sections = [{ items: [{ id: "a", label: "Alpha" }] }];
type RootProps = { styles?: { root: ViewStyle }; style?: ViewStyle };
const ToastTrigger = (props: RootProps) => {
  const { show } = ui.useToast();
  return (
    <ui.Button onPress={() => show({ title: "Saved", ...props })}>
      Show
    </ui.Button>
  );
};

const FillBar = (props: RootProps) => {
  const fill = ui.useAiFormFill({ fields: [], values: {}, onChange: noop });
  return <ui.AiFillBar fill={fill} {...props} />;
};

const OpenPopover = (props: RootProps) => {
  const anchor = useRef<ViewInstance>(null);
  return (
    <>
      <View
        ref={(node) => {
          // The test page has no layout, so the anchor says where it is.
          if (node)
            Object.assign(node, {
              measureInWindow: (
                answer: (x: number, y: number, w: number, h: number) => void,
              ) => answer(20, 20, 200, 40),
            });
          anchor.current = node;
        }}
      />
      <ui.Popover
        visible
        onClose={noop}
        aria-label="Crew"
        anchor={anchor}
        {...props}
      >
        <ui.Text>Six people</ui.Text>
      </ui.Popover>
    </>
  );
};

const cases: Record<ui.ComponentName, (props: RootProps) => ReactNode> = {
  Accordion: (props) => (
    <ui.Accordion {...props}>
      <ui.AccordionItem value="a" title="Alpha">
        <ui.Text>Details</ui.Text>
      </ui.AccordionItem>
    </ui.Accordion>
  ),
  ActionMenu: (props) => (
    <ui.ActionMenu
      actions={[{ id: "a", label: "Archive", onPress: noop }]}
      {...props}
    />
  ),
  ActivityTimeline: (props) => <ui.ActivityTimeline items={[]} {...props} />,
  AiChatPanel: (props) => <ui.AiChatPanel onSend={noop} {...props} />,
  AiFillBar: (props) => <FillBar {...props} />,
  AppShell: (props) => (
    <ui.AppShell sections={sections} {...props}>
      {null}
    </ui.AppShell>
  ),
  Avatar: (props) => <ui.Avatar name="Ana Ruiz" {...props} />,
  AuthScreen: (props) => (
    <ui.AuthScreen
      brand={{ title: "Sign in" }}
      onSendCode={noop}
      onVerify={noop}
      {...props}
    />
  ),
  Badge: (props) => <ui.Badge {...props}>New</ui.Badge>,
  Banner: (props) => <ui.Banner title="Note" {...props} />,
  BottomSheet: (props) => (
    <ui.BottomSheet {...panel} {...props}>
      {null}
    </ui.BottomSheet>
  ),
  Button: (props) => <ui.Button {...props}>Save</ui.Button>,
  Calendar: (props) => (
    <ui.Calendar value="2026-03-12" onValueChange={noop} {...props} />
  ),
  Card: (props) => <ui.Card {...props}>{null}</ui.Card>,
  Checkbox: (props) => (
    <ui.Checkbox label="Agree" checked onCheckedChange={noop} {...props} />
  ),
  Collapsible: (props) => (
    <ui.Collapsible open {...props}>
      <ui.Text>Details</ui.Text>
    </ui.Collapsible>
  ),
  Combobox: (props) => (
    <ui.Combobox value={null} onValueChange={noop} {...props} />
  ),
  CommandPalette: (props) => (
    <ui.CommandPalette visible onClose={noop} commands={[]} {...props} />
  ),
  ConfirmDialog: (props) => (
    <ui.ConfirmDialog {...panel} onConfirm={noop} {...props} />
  ),
  CopyField: (props) => <ui.CopyField value="sk-demo-1234" {...props} />,
  DateField: (props) => (
    <ui.DateField value={null} onValueChange={noop} {...props} />
  ),
  DateRangeFilter: (props) => (
    <ui.DateRangeFilter
      value={{ start: null, end: null }}
      onValueChange={noop}
      {...props}
    />
  ),
  Dialog: (props) => <ui.Dialog {...panel} {...props} />,
  Drawer: (props) => (
    <ui.Drawer {...panel} {...props}>
      {null}
    </ui.Drawer>
  ),
  EmptyState: (props) => <ui.EmptyState title="Nothing" {...props} />,
  FileField: (props) => (
    <ui.FileField
      value={[]}
      onValueChange={noop}
      upload={async () => "stored"}
      {...props}
    />
  ),
  FilterBar: (props) => <ui.FilterBar facets={[]} {...props} />,
  FilterPills: (props) => (
    <ui.FilterPills
      aria-label="Filter"
      options={[]}
      value={null}
      onValueChange={noop}
      {...props}
    />
  ),
  HitlActionCard: (props) => (
    <ui.HitlActionCard
      action={{ id: "a", risk: "write", title: "Update" }}
      onApprove={noop}
      {...props}
    />
  ),
  IconButton: (props) => (
    <ui.IconButton icon={X} aria-label="Close" {...props} />
  ),
  Input: (props) => <ui.Input value="" onChangeText={noop} {...props} />,
  KeyboardSafeView: (props) => (
    <ui.KeyboardSafeView {...props}>{null}</ui.KeyboardSafeView>
  ),
  KeyboardStickyFooter: (props) => (
    <ui.KeyboardStickyFooter {...props}>{null}</ui.KeyboardStickyFooter>
  ),
  // The public one draws nothing outside iOS.
  KeyboardToolbar: (props) => <KeyboardToolbarBar id="bar" {...props} />,
  LoadMore: (props) => (
    <ui.LoadMore loadedCount={1} hasMore onLoadMore={noop} {...props} />
  ),
  MarkdownView: (props) => <ui.MarkdownView value="Hello" {...props} />,
  McpConnectionsPanel: (props) => (
    <ui.McpConnectionsPanel
      endpointUrl="https://example.com/mcp"
      status="connected"
      clients={[]}
      {...props}
    />
  ),
  OAuthConsentCard: (props) => (
    <ui.OAuthConsentCard
      client={{ name: "Claude", redirectHost: "claude.ai" }}
      scopes={[]}
      account={{ email: "sam@example.com" }}
      onApprove={noop}
      onDeny={noop}
      {...props}
    />
  ),
  OtpInput: (props) => <ui.OtpInput value="" onValueChange={noop} {...props} />,
  PasskeyList: (props) => <ui.PasskeyList passkeys={[]} {...props} />,
  Popover: (props) => <OpenPopover {...props} />,
  RadioGroup: (props) => (
    <ui.RadioGroup
      aria-label="Choice"
      options={[{ value: "a", label: "Alpha" }]}
      value="a"
      onValueChange={noop}
      {...props}
    />
  ),
  RecordActionBar: (props) => (
    <ui.RecordActionBar
      placement="bar"
      actions={[{ id: "a", slot: "bar", label: "Copy", icon: X, run: noop }]}
      run={noop}
      {...props}
    />
  ),
  RecordDetailView: (props) => <ui.RecordDetailView title="Job" {...props} />,
  RecordForm: (props) => (
    <ui.RecordForm
      schema={z.object({})}
      fields={[]}
      onSubmit={noop}
      {...props}
    />
  ),
  RecordSaveBar: (props) => (
    <ui.RecordSaveBar dirty onSave={noop} onDiscard={noop} {...props} />
  ),
  RecordTable: (props) => (
    <ui.RecordTable
      aria-label="Jobs"
      rows={["a"]}
      columns={[{ key: "id", header: "Id", value: (row) => row }]}
      getRowId={(row) => row}
      {...props}
    />
  ),
  ResponsiveGrid: (props) => (
    <ui.ResponsiveGrid {...props}>{null}</ui.ResponsiveGrid>
  ),
  ScreenHeader: (props) => <ui.ScreenHeader title="Jobs" {...props} />,
  SegmentedControl: (props) => (
    <ui.SegmentedControl
      aria-label="View"
      options={[{ value: "a", label: "A" }]}
      value="a"
      onValueChange={noop}
      {...props}
    />
  ),
  SearchableFilter: (props) => (
    <ui.SearchableFilter
      label="Status"
      value={[]}
      onValueChange={noop}
      {...props}
    />
  ),
  Select: (props) => (
    <ui.Select options={[]} value={null} onValueChange={noop} {...props} />
  ),
  SettingsGroup: (props) => (
    <ui.SettingsGroup {...props}>{null}</ui.SettingsGroup>
  ),
  SettingsRow: (props) => <ui.SettingsRow label="Alerts" {...props} />,
  SideMenu: (props) => <ui.SideMenu sections={sections} {...props} />,
  Skeleton: (props) => <ui.Skeleton {...props} />,
  SideMenuBrand: (props) => (
    <ui.SideMenuBrand mark={null} name="Acme" {...props} />
  ),
  Sparkline: (props) => <ui.Sparkline values={[1, 2]} {...props} />,
  StatStrip: (props) => (
    <ui.StatStrip items={[{ label: "Open", value: 4 }]} {...props} />
  ),
  Switch: (props) => (
    <ui.Switch label="On" value onValueChange={noop} {...props} />
  ),
  TimeSeriesChart: (props) => (
    <ui.TimeSeriesChart aria-label="Latency" series={[]} {...props} />
  ),
  Tabs: (props) => (
    <ui.Tabs
      aria-label="Tabs"
      items={[]}
      value=""
      onValueChange={noop}
      {...props}
    />
  ),
  TextArea: (props) => <ui.TextArea value="" onChangeText={noop} {...props} />,
  TimeField: (props) => (
    <ui.TimeField value={null} onValueChange={noop} {...props} />
  ),
  Toast: (props) => <ToastTrigger {...props} />,
};

describe.each(Object.entries(cases))("%s root", (name, element) => {
  it("takes theme, styles and style in that order", () => {
    const theme = ui.createTheme("executiveLight", {
      components: { [name]: { root: { zIndex: 91 } } },
    });
    const show = (props: RootProps) => {
      const view = mount(element(props), theme);
      if (name === "Toast") press(byRole("button", "Show"));
      const seen = [91, 92, 93].filter(hasMarker);
      view.rerender(null);
      return seen;
    };
    const styles = { root: { zIndex: 92 } };
    expect(show({})).toEqual([91]);
    expect(show({ styles })).toEqual([92]);
    expect(show({ styles, style: { zIndex: 93 } })).toEqual([93]);
  });
});

describe("slots inside a component", () => {
  it("passes a card's styles to its header, content and footer", () => {
    mount(
      <ui.Card styles={{ title: { zIndex: 91 }, content: { zIndex: 92 } }}>
        <ui.CardHeader title="Costs" />
        <ui.CardContent style={{ zIndex: 93 }}>{null}</ui.CardContent>
      </ui.Card>,
    );
    expect([91, 92, 93].map(hasMarker)).toEqual([true, false, true]);
  });

  it("gives icons a custom label color", () => {
    mount(
      <ui.Button leftIcon={X} styles={{ label: { color: "#123456" } }}>
        Close
      </ui.Button>,
    );
    expect(document.querySelector("svg")?.getAttribute("stroke")).toBe(
      "#123456",
    );
  });

  it("applies a state slot only in that state", () => {
    const tabs = (value: string) => (
      <ui.UIProvider>
        <ui.Tabs
          aria-label="Tabs"
          items={[{ value: "a", label: "A" }]}
          value={value}
          onValueChange={noop}
          styles={{ tabSelected: { zIndex: 91 } }}
        />
      </ui.UIProvider>
    );
    const view = render(tabs("b"));
    expect(hasMarker(91)).toBe(false);
    view.rerender(tabs("a"));
    expect(hasMarker(91)).toBe(true);
  });
});

describe("a panel that does not scroll", () => {
  it.each([
    ["BottomSheet", ui.BottomSheet],
    ["Drawer", ui.Drawer],
  ] as const)("%s still takes body styles", (name, Panel) => {
    const theme = ui.createTheme("executiveLight", {
      components: { [name]: { body: { zIndex: 91 } } },
    });
    const show = (styles?: { body: ViewStyle }) => {
      const view = mount(
        <Panel {...panel} scrollable={false} styles={styles}>
          {null}
        </Panel>,
        theme,
      );
      const seen = [91, 92].filter(hasMarker);
      view.rerender(null);
      return seen;
    };
    expect(show()).toEqual([91]);
    expect(show({ body: { zIndex: 92 } })).toEqual([92]);
  });

  it("can leave its header to the content", () => {
    mount(
      <ui.Drawer {...panel} hideHeader>
        {null}
      </ui.Drawer>,
    );
    expect(byRole("button", "Close")).toBeUndefined();
    expect(byRole("dialog", "Panel")).toBeDefined();
  });
});

describe("theme variant slots", () => {
  const theme = ui.createTheme("executiveLight", {
    components: {
      Button: { primary: { zIndex: 91 }, disabled: { zIndex: 92 } },
      Card: { default: { zIndex: 93 } },
      RecordTable: { headerText: { color: "#123456" } },
    },
  });

  it("lose to the styles prop, whatever slot it names", () => {
    mount(
      <>
        <ui.Button styles={{ root: { zIndex: 81 } }}>Save</ui.Button>
        <ui.Button disabled styles={{ root: { zIndex: 82 } }}>
          Send
        </ui.Button>
        <ui.Card styles={{ root: { zIndex: 83 } }}>{null}</ui.Card>
      </>,
      theme,
    );
    expect([81, 82, 83].map(hasMarker)).toEqual([true, true, true]);
    expect([91, 92, 93].map(hasMarker)).toEqual([false, false, false]);
  });

  it("color the sort arrow with the header text", () => {
    mount(
      <ui.RecordTable
        aria-label="Rows"
        rows={[{ id: "1" }]}
        columns={[{ key: "id", header: "Id", value: (row) => row.id }]}
        getRowId={(row) => row.id}
        initialSort={{ key: "id", direction: "asc" }}
      />,
      theme,
    );
    const arrow = byRole("button", "Sort by Id")?.querySelector("svg");
    expect(arrow?.getAttribute("stroke")).toBe("#123456");
  });
});

describe("theme recipes in components", () => {
  it("applies fonts, density and borders", () => {
    mount(
      <>
        <ui.Heading level={3}>Costs</ui.Heading>
        <ui.Button>Save</ui.Button>
        <ui.Input aria-label="Name" value="" onChangeText={noop} />
      </>,
      ui.createTheme("executiveLight", {
        fonts: { sans: "Body Face", heading: "Head Face" },
        density: "compact",
        borders: { width: 3 },
      }),
    );
    const styleOf = (element: Element | null | undefined) =>
      getComputedStyle(element ?? never());
    expect(styleOf(byRole("heading", "Costs")).fontFamily).toContain(
      "Head Face",
    );
    expect(styleOf(document.querySelector("input")).fontFamily).toContain(
      "Body Face",
    );
    const button = styleOf(byRole("button", "Save"));
    expect(button.minHeight).toBe("34px");
    expect(button.borderTopWidth).toBe("3px");
  });

  it("accepts a theme written before recipes existed", () => {
    const { fonts, density, borders, shadows, components, ...older } =
      ui.themePresets.midnight;
    mount(<ui.Button>Save</ui.Button>, older);
    const button = byRole("button", "Save") ?? never();
    expect(getComputedStyle(button).minHeight).toBe("40px");
  });
});

describe("AppShell safe areas", () => {
  it("pads the narrow top bar and leaves no margin", () => {
    const insets = { top: 0, right: 40, bottom: 20, left: 44 };
    mount(
      <SafeAreaInsetsContext.Provider value={insets}>
        <ui.AppShell mode="drawer" sections={sections} title="Jobs">
          {null}
        </ui.AppShell>
      </SafeAreaInsetsContext.Provider>,
    );
    const bar = document.querySelector("header") ?? never();
    const { marginLeft, paddingLeft, paddingRight } = getComputedStyle(bar);
    expect(marginLeft).toBe("0px");
    expect(paddingLeft).toBe("48px");
    expect(paddingRight).toBe("56px");
  });
});

describe("shared interactions", () => {
  it("closes only the top overlay on Escape", () => {
    const closeOuter = vi.fn();
    const closeInner = vi.fn();
    mount(
      <ui.Dialog visible onClose={closeOuter} title="Outer">
        <ui.Dialog visible onClose={closeInner} title="Inner" />
      </ui.Dialog>,
    );
    pressKey("Escape");
    expect(closeInner).toHaveBeenCalledTimes(1);
    expect(closeOuter).not.toHaveBeenCalled();
  });

  it("ignores Escape while a dialog is busy", () => {
    const onClose = vi.fn();
    mount(<ui.Dialog visible busy onClose={onClose} title="Saving" />);
    pressKey("Escape");
    expect(onClose).not.toHaveBeenCalled();
  });

  it("drives Select from the keyboard", async () => {
    const onValueChange = vi.fn();
    const onClose = vi.fn();
    mount(
      <ui.Select
        aria-label="Site"
        testID="site"
        options={[
          { value: "a", label: "Harbor" },
          { value: "b", label: "Mill" },
        ]}
        value="a"
        onValueChange={onValueChange}
        onClose={onClose}
      />,
    );
    pressKey("ArrowDown", byTestId("site"));
    // The popover measures its anchor on the next tick.
    await act(() => new Promise((resolve) => setTimeout(resolve, 5)));
    const list = byRole("listbox", "Site") ?? never();
    pressKey("ArrowDown", list);
    pressKey("Enter", list);
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith("b");
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("locks a destructive action until it is acknowledged, every time", async () => {
    const onConfirm = vi.fn();
    const dialog = (visible: boolean) => (
      <ui.UIProvider>
        <ui.DoubleConfirmDialog
          visible={visible}
          onClose={noop}
          onConfirm={onConfirm}
          title="Delete?"
          acknowledgement="I understand"
        />
      </ui.UIProvider>
    );
    const view = render(dialog(true));
    press(byTestId("confirm-action"));
    expect(onConfirm).not.toHaveBeenCalled();

    press(byRole("checkbox", "I understand"));
    view.rerender(dialog(false));
    view.rerender(dialog(true));
    press(byTestId("confirm-action"));
    expect(onConfirm).not.toHaveBeenCalled();

    press(byRole("checkbox", "I understand"));
    await act(async () => press(byTestId("confirm-action")));
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });
});
