import {
  AppShell,
  AppShellMenuButton,
  Button,
  createThemedStyles,
  findSideMenuItem,
  Heading,
  Input,
  PortalProvider,
  ScreenHeader,
  SideMenuBrand,
  Switch,
  Text,
  useResponsive,
  useSideMenu,
  type AppShellProps,
  type SideMenuSection,
} from "@phouse/ui";
import CalendarDays from "lucide-react-native/icons/calendar-days";
import ClipboardList from "lucide-react-native/icons/clipboard-list";
import HardHat from "lucide-react-native/icons/hard-hat";
import LayoutDashboard from "lucide-react-native/icons/layout-dashboard";
import ReceiptText from "lucide-react-native/icons/receipt-text";
import Search from "lucide-react-native/icons/search";
import Truck from "lucide-react-native/icons/truck";
import Users from "lucide-react-native/icons/users";
import { useState, type ReactNode } from "react";
import { View } from "react-native";
import { SafeAreaInsetsContext } from "react-native-safe-area-context";
import { DetailList } from "../components/DetailList";
import { Page, Section } from "../components/Page";

const sections: readonly SideMenuSection[] = [
  {
    items: [{ id: "today", label: "Today", icon: LayoutDashboard }],
  },
  {
    title: "Site work",
    items: [
      { id: "requests", label: "Requests", icon: ClipboardList, badge: 12 },
      { id: "schedule", label: "Schedule", icon: CalendarDays },
      { id: "deliveries", label: "Deliveries", icon: Truck, badge: "2 late" },
    ],
  },
  {
    title: "Office",
    items: [
      { id: "invoices", label: "Invoices", icon: ReceiptText, badge: 4 },
      { id: "crew", label: "Crew", icon: Users },
      { id: "safety", label: "Safety audits", icon: HardHat, disabled: true },
    ],
  },
];

const NavigationAndSideMenu = () => {
  const styles = useStyles();
  const { isWide } = useResponsive();
  const [open, setOpen] = useState(false);
  const [closeOnSelect, setCloseOnSelect] = useState(true);
  return (
    <Page
      title="Navigation & side menu"
      description="AppShell frames an app with a sidebar on wide screens and a hamburger menu on narrow ones. This showcase runs on it."
    >
      <Section
        stacked
        title="Hamburger menu"
        description="This preview always uses the drawer. Open it with the menu button. Close it with the X, the backdrop, Escape or by picking an item."
      >
        <View style={styles.example}>
          <View style={isWide ? styles.controlsWide : styles.controls}>
            <Button
              variant="outline"
              onPress={() => setOpen(true)}
              testID="open-menu-outside"
            >
              Open from outside
            </Button>
            <View style={isWide && styles.toggle}>
              <Switch
                label="Close after picking an item"
                value={closeOnSelect}
                onValueChange={setCloseOnSelect}
              />
            </View>
          </View>
          <Preview label="Hamburger menu preview" testID="drawer-preview">
            <SampleApp
              mode="drawer"
              open={open}
              onOpenChange={setOpen}
              closeOnSelect={closeOnSelect}
            />
          </Preview>
        </View>
      </Section>

      <Section
        stacked
        title="Sidebar and icon rail"
        description="The button beside the brand shrinks the sidebar to icons. Dots mark items with a badge, and labels show on hover."
      >
        <Preview label="Sidebar preview" testID="sidebar-preview">
          <SampleApp mode="sidebar" collapsible defaultCollapsed={!isWide} />
        </Preview>
      </Section>

      <Section
        stacked
        title="One bar for the screen"
        description="The shell leaves out its top bar, and the menu button sits in the screen's own header. The menu has a search and sections that close."
      >
        <Preview label="Screen header preview" testID="header-shell-preview">
          <SearchableApp />
        </Preview>
      </Section>

      <Section title="Modes" description="Set mode on AppShell.">
        <DetailList
          details={[
            {
              label: "responsive (default)",
              value: "Sidebar from 960px, drawer below",
            },
            { label: "drawer", value: "Hamburger menu at every width" },
            { label: "sidebar", value: "Sidebar at every width" },
          ]}
        />
      </Section>
    </Page>
  );
};

/** A bounded app window. Its overlays and safe areas stay inside the frame. */
const Preview = ({
  label,
  testID,
  children,
}: {
  label: string;
  testID: string;
  children: ReactNode;
}) => {
  const styles = useStyles();
  return (
    <View
      role="group"
      aria-label={label}
      testID={testID}
      style={styles.preview}
    >
      <SafeAreaInsetsContext.Provider value={noInsets}>
        <PortalProvider contained>{children}</PortalProvider>
      </SafeAreaInsetsContext.Provider>
    </View>
  );
};

const noInsets = { top: 0, right: 0, bottom: 0, left: 0 };

const SampleApp = (
  props: Omit<
    AppShellProps,
    "children" | "sections" | "activeId" | "onSelectItem"
  >,
) => {
  const styles = useStyles();
  const [activeId, setActiveId] = useState("requests");
  const active = findSideMenuItem(sections, activeId);
  return (
    <AppShell
      {...props}
      aria-label="Sample navigation"
      brand={
        <SideMenuBrand
          mark={<Monogram>H</Monogram>}
          name="Harbor Point"
          subtitle="Tower B"
        />
      }
      sections={sections}
      activeId={activeId}
      onSelectItem={({ id }) => setActiveId(id)}
      footer={<Account />}
      title={active?.label}
    >
      <View style={styles.sample}>
        <Heading level={3} variant="title">
          {active?.label ?? ""}
        </Heading>
        <Text tone="muted">Pick another item to change this view.</Text>
      </View>
    </AppShell>
  );
};

const closableSections = sections.map((section) => ({
  ...section,
  collapsible: true,
}));

/** The shell of an app whose screens bring their own header. */
const SearchableApp = () => {
  const styles = useStyles();
  const [activeId, setActiveId] = useState("requests");
  const [query, setQuery] = useState("");
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    Office: false,
  });
  const wanted = query.trim().toLowerCase();
  const found = closableSections
    .map((section) => ({
      ...section,
      items: section.items.filter(({ label }) =>
        label.toLowerCase().includes(wanted),
      ),
    }))
    .filter(({ items }) => items.length > 0);
  return (
    <AppShell
      mode="drawer"
      hideTopBar
      aria-label="Searchable navigation"
      brand={
        <SideMenuBrand mark={<Monogram>H</Monogram>} name="Harbor Point" />
      }
      topSlot={
        <Input
          aria-label="Find a page"
          placeholder="Find a page"
          size="toolbar"
          leftIcon={Search}
          clearable
          value={query}
          onChangeText={setQuery}
        />
      }
      sections={found}
      // A search shows what it finds, also in a closed section.
      openSections={
        wanted === ""
          ? openSections
          : Object.fromEntries(found.map(({ title = "" }) => [title, true]))
      }
      onOpenSectionsChange={wanted === "" ? setOpenSections : undefined}
      activeId={activeId}
      onSelectItem={({ id }) => setActiveId(id)}
      chromeDataSet={{ print: "hide" }}
    >
      <View style={styles.sample}>
        <ScreenHeader
          level={2}
          leading={<AppShellMenuButton />}
          breadcrumbs={[
            { label: "Harbor Point", onPress: () => setActiveId("today") },
            { label: "Tower B", onPress: () => setActiveId("today") },
          ]}
          title={findSideMenuItem(sections, activeId)?.label ?? ""}
        />
        <Text tone="muted">Open the menu with the button in this header.</Text>
      </View>
    </AppShell>
  );
};

const Account = () => {
  const styles = useStyles();
  const { collapsed } = useSideMenu();
  return (
    <View style={styles.account}>
      <Monogram>DO</Monogram>
      {!collapsed && (
        <View style={styles.accountText}>
          <Text variant="label" numberOfLines={1}>
            Dana Okafor
          </Text>
          <Text variant="caption" tone="subtle" numberOfLines={1}>
            Site manager
          </Text>
        </View>
      )}
    </View>
  );
};

const Monogram = ({ children }: { children: string }) => {
  const styles = useStyles();
  return (
    <View aria-hidden style={styles.monogram}>
      <Text variant="caption" style={styles.monogramText}>
        {children}
      </Text>
    </View>
  );
};

const useStyles = createThemedStyles(({ borders, colors, radii, spacing }) => ({
  example: { gap: spacing.lg },
  controls: { gap: spacing.sm },
  controlsWide: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.xl,
  },
  toggle: { width: 280 },
  preview: {
    borderColor: colors.borderStrong,
    borderRadius: radii.lg,
    borderWidth: borders.width,
    height: 540,
    overflow: "hidden",
  },
  sample: { gap: spacing.sm, padding: spacing.xl },
  account: { alignItems: "center", flexDirection: "row", gap: spacing.md },
  accountText: { flex: 1, minWidth: 0 },
  monogram: {
    alignItems: "center",
    backgroundColor: colors.text,
    borderRadius: radii.md,
    height: 28,
    justifyContent: "center",
    width: 28,
  },
  monogramText: { color: colors.textInverse, fontWeight: "600" },
}));

export default NavigationAndSideMenu;
