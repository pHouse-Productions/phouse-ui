import {
  Badge,
  Button,
  Card,
  CardContent,
  createThemedStyles,
  Heading,
  Input,
  resolveSlotStyles,
  SegmentedControl,
  SideMenu,
  Text,
  ThemeRegion,
  useResponsive,
  useTheme,
  type ComponentSlots,
  type SideMenuSection,
} from "@phouse/ui";
import Hammer from "lucide-react-native/icons/hammer";
import House from "lucide-react-native/icons/house";
import Users from "lucide-react-native/icons/users";
import type { ReactNode } from "react";
import { Platform, View, type ViewInstance } from "react-native";

const sections: readonly SideMenuSection[] = [
  {
    title: "Yard",
    items: [
      { id: "preview-today", label: "Today", icon: House },
      { id: "preview-jobs", label: "Jobs", icon: Hammer },
      { id: "preview-crew", label: "Crew", icon: Users },
    ],
  },
];

const ignore = () => undefined;

/** Takes the sample out of the tab order and away from screen readers. */
const makeInert = (node: ViewInstance | null) => {
  if (Platform.OS === "web" && node instanceof HTMLElement) node.inert = true;
};

/**
 * A tiny screen in the theme around it. These are the real components, so it
 * shows the real font, borders, fields, shadows and menu.
 */
export const SkinPreview = ({ title }: { title: string }) => {
  const styles = useStyles();
  const { isWide } = useResponsive();
  return (
    <View
      ref={makeInert}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={styles.screen}
    >
      <ThemeRegion name="menu">
        <Rail>
          <SideMenu sections={sections} activeId="preview-jobs" />
        </Rail>
      </ThemeRegion>
      <View style={styles.page}>
        <Heading
          level={3}
          variant="display"
          style={isWide ? styles.title : styles.titleNarrow}
        >
          {title}
        </Heading>
        <Card padding="sm">
          <CardContent style={styles.metrics}>
            <Metric label="Open value" value="$118,400" />
            <Badge tone="warning">On hold</Badge>
          </CardContent>
        </Card>
        <Input label="Cost code" value="HP-2040" onChangeText={ignore} />
        <View style={styles.actions}>
          <Button size="sm">Approve</Button>
          <Button size="sm" variant="outline">
            Ask
          </Button>
          <SegmentedControl
            aria-label="View"
            size="sm"
            options={[
              { value: "list", label: "List" },
              { value: "map", label: "Map" },
            ]}
            value="list"
            onValueChange={ignore}
          />
        </View>
      </View>
    </View>
  );
};

const Metric = ({ label, value }: { label: string; value: string }) => (
  <View>
    <Text variant="caption" tone="muted">
      {label}
    </Text>
    <Text variant="title" tabular>
      {value}
    </Text>
  </View>
);

/** The app shell's sidebar frame, without the shell. */
const Rail = ({ children }: { children: ReactNode }) => {
  const styles = useStyles();
  const { components } = useTheme().theme;
  return (
    <View
      style={[
        resolveSlotStyles<ComponentSlots["AppShell"], "sidebar">("sidebar", {
          base: styles.rail,
          theme: components?.AppShell,
        }),
        styles.railWidth,
      ]}
    >
      {children}
    </View>
  );
};

const useStyles = createThemedStyles(
  ({ borders, colors, spacing, typography }) => {
    // Titles run up to 64px on a page. A tile has room for about half.
    const { fontSize, letterSpacing, lineHeight } = typography.display;
    const scale = Math.min(1, 0.55 + 6 / fontSize);
    const titleAt = (size: number) => ({
      fontSize: Math.round(fontSize * size),
      letterSpacing: letterSpacing * size,
      lineHeight: Math.round(lineHeight * size),
    });
    return {
      screen: {
        backgroundColor: colors.canvas,
        flexDirection: "row",
        flexGrow: 1,
        pointerEvents: "none",
      },
      rail: {
        backgroundColor: colors.surface,
        borderRightColor: colors.border,
        borderRightWidth: borders.width,
      },
      railWidth: { paddingTop: spacing.sm, width: 132 },
      page: {
        flex: 1,
        gap: spacing.lg,
        minWidth: 0,
        paddingHorizontal: 20,
        paddingVertical: 22,
      },
      title: titleAt(scale),
      // Keeps the longest single words whole on a phone.
      titleNarrow: titleAt(Math.min(scale, 24 / fontSize)),
      metrics: {
        alignItems: "center",
        flexDirection: "row",
        flexWrap: "wrap",
        gap: spacing.sm,
        justifyContent: "space-between",
      },
      actions: {
        alignItems: "center",
        flexDirection: "row",
        flexWrap: "wrap",
        gap: 12,
      },
    };
  },
);
