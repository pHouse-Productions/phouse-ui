import ArrowLeft from "lucide-react-native/icons/arrow-left";
import FileSearch from "lucide-react-native/icons/file-search";
import X from "lucide-react-native/icons/x";
import { useState, type ReactNode, type Ref } from "react";
import {
  Animated,
  ScrollView,
  View,
  type ScrollViewInstance,
} from "react-native";
import { keyboardScrollProps } from "../keyboard/keyboard";
import { KeyboardSafeView } from "../keyboard/KeyboardSafeView";
import { KeyboardStickyFooter } from "../keyboard/KeyboardStickyFooter";
import type { DrawerExpandProps } from "../platform/DrawerFrame";
import { useControllableState } from "../platform/useControllableState";
import { useToggleValue } from "../platform/useMotion";
import { getBrowserWindow } from "../platform/web";
import { useSlots, type SlotProps, type SlotResolver } from "../theme/slots";
import { createThemedStyles } from "../theme/ThemeProvider";
import { getDensityScale } from "../tokens/density";
import { breakpoints, textSize } from "../tokens/scales";
import type { StatusTone } from "../tokens/theme";
import { ActionMenu } from "./ActionMenu";
import { Badge, type BadgeProps } from "./Badge";
import { Banner } from "./Banner";
import { Button, type ButtonProps } from "./Button";
import { useContentExpand } from "./drawerExpand";
import { EmptyState } from "./EmptyState";
import type { IconComponent } from "./icon";
import { IconButton } from "./IconButton";
import { ActionRow } from "./overlayParts";
import {
  ResponsiveGrid,
  useOwnWidth,
  type GridColumns,
} from "./ResponsiveGrid";
import { Skeleton } from "./Skeleton";
import { Tabs } from "./Tabs";
import { Heading, Text } from "./Text";

export type DetailBadge = {
  label: string;
  tone?: StatusTone;
  dot?: boolean;
  variant?: BadgeProps["variant"];
  icon?: IconComponent;
};
export type DetailAction = {
  label: string;
  onPress?: () => void;
  href?: string;
  icon?: IconComponent;
  variant?: ButtonProps["variant"];
  loading?: boolean;
  disabled?: boolean;
  testID?: string;
};
export type DetailMetadata = {
  label: string;
  value: ReactNode;
  fullWidth?: boolean;
};

export type DetailTab<Value extends string = string> = {
  value: Value;
  label: string;
  count?: number;
  content: ReactNode;
};

export type RecordDetailViewProps<Tab extends string = string> =
  SlotProps<"RecordDetailView"> &
    // In a side `Drawer` the button is on unless `expandable` is false.
    DrawerExpandProps & {
      title?: string;
      subtitle?: string;
      status?: DetailBadge;
      badge?: DetailBadge;
      badges?: readonly DetailBadge[];
      /** The one main action. */
      primaryAction?: DetailAction;
      secondaryActions?: readonly DetailAction[];
      /** Rare or risky actions, behind a "More actions" button. */
      overflowActions?: readonly DetailAction[];
      headerExtra?: ReactNode;
      onBack?: () => void;
      onClose?: () => void;
      metadata?: readonly DetailMetadata[];
      /** Columns by the view's own width, so a drawer gets fewer. */
      metadataColumns?: GridColumns;
      tabs?: readonly DetailTab<Tab>[];
      /** Controls the open tab. Leave it out to let the view own it. */
      tab?: Tab;
      defaultTab?: Tab;
      onTabChange?: (tab: Tab) => void;
      loading?: boolean;
      missing?: boolean;
      missingMessage?: string;
      error?: string;
      scrollRef?: Ref<ScrollViewInstance>;
      scrollEnabled?: boolean;
      /** Content above the tabs, or all of it when there are none. */
      children?: ReactNode;
      /** Stays at the bottom, above the phone keyboard. */
      footer?: ReactNode;
    };

/**
 * One record: what it is, its key facts and its sections. Use it as a page, or
 * in a `Drawer` with `hideHeader`, `scrollable={false}` and `size="full"`. There it
 * also has a button that widens the drawer to the whole window.
 */
export const RecordDetailView = <Tab extends string = string>({
  title = "",
  subtitle,
  status,
  badge,
  badges = [],
  primaryAction,
  secondaryActions = [],
  overflowActions = [],
  headerExtra,
  onBack,
  onClose,
  metadata = [],
  metadataColumns = { sm: 2, md: 3, lg: 4 },
  tabs = [],
  tab: controlledTab,
  defaultTab,
  onTabChange,
  loading = false,
  missing = false,
  missingMessage,
  error,
  scrollRef,
  scrollEnabled = true,
  children,
  footer,
  expandable,
  expanded,
  defaultExpanded,
  onExpandedChange,
  onExpand,
  expandHref,
  expandLabel,
  collapseLabel,
  styles: slotStyles,
  style,
}: RecordDetailViewProps<Tab>) => {
  const styles = useStyles();
  const slot = useSlots("RecordDetailView", slotStyles);
  const { width, onLayout } = useOwnWidth();
  const expandButton = useContentExpand({
    expandable,
    expanded,
    defaultExpanded,
    onExpandedChange,
    onExpand,
    expandHref,
    expandLabel,
    collapseLabel,
  });
  const [chosenTab, setTab] = useControllableState<Tab | undefined>(
    controlledTab,
    defaultTab ?? tabs[0]?.value,
    (next) => {
      if (next !== undefined) onTabChange?.(next);
    },
  );
  const active = tabs.find(({ value }) => value === chosenTab) ?? tabs[0];
  // A visited tab stays mounted, so an unsaved edit survives a look elsewhere.
  const [visited, setVisited] = useState<ReadonlySet<string>>(new Set());
  if (active && !visited.has(active.value))
    setVisited(new Set([...visited, active.value]));

  const isBlocked = loading || missing;
  const allBadges = [
    ...(status ? [status] : []),
    ...(badge ? [badge] : []),
    ...badges,
  ];
  const roomy = width >= breakpoints.wide;
  const actions = !isBlocked &&
    (primaryAction || secondaryActions.length > 0 || headerExtra) && (
      <View style={slot("actions", styles.actions)}>
        {headerExtra}
        {secondaryActions.map((action) => (
          <HeaderAction key={action.label} action={action} variant="outline" />
        ))}
        {primaryAction && (
          <HeaderAction action={primaryAction} variant="primary" />
        )}
      </View>
    );
  const hasIntro = Boolean(error) || metadata.length > 0 || Boolean(children);

  return (
    <KeyboardSafeView
      scrollable={false}
      style={slot("root", styles.root, style)}
    >
      <View style={styles.fill} onLayout={onLayout}>
        <View style={slot("header", styles.header)}>
          <View style={styles.headerRow}>
            {onBack && (
              <IconButton
                icon={ArrowLeft}
                size="sm"
                aria-label="Back"
                onPress={() => onBack()}
              />
            )}
            <View style={styles.headerText}>
              <View style={styles.titleRow}>
                {loading && !title ? (
                  <Skeleton variant="text" lines={1} width="55%" />
                ) : (
                  <Heading
                    level={2}
                    style={slot("title", styles.title)}
                    testID="detail-title"
                  >
                    {title}
                  </Heading>
                )}
                {!isBlocked && allBadges.length > 0 && (
                  <View style={styles.badges}>
                    {allBadges.map((b, i) => (
                      <Badge
                        key={`${i}-${b.label}`}
                        tone={b.tone}
                        dot={b.dot}
                        variant={b.variant}
                        icon={b.icon}
                      >
                        {b.label}
                      </Badge>
                    ))}
                  </View>
                )}
              </View>
              {subtitle && !loading && (
                <Text tone="muted" style={slot("subtitle", styles.subtitle)}>
                  {subtitle}
                </Text>
              )}
            </View>
            {roomy && actions}
            {!isBlocked && overflowActions.length > 0 && (
              <ActionMenu
                actions={overflowActions.map(
                  ({ variant, href, onPress, ...action }) => ({
                    ...action,
                    id: action.label,
                    destructive: variant === "danger",
                    onPress: () => {
                      if (onPress) onPress();
                      else if (href) getBrowserWindow()?.location.assign(href);
                    },
                  }),
                )}
                size="sm"
                testID="detail-more"
                styles={{
                  popover: slot("menu"),
                  item: slot("menuItem"),
                  itemLabel: slot("menuItemLabel"),
                }}
              />
            )}
            {expandButton}
            {onClose && (
              <IconButton
                icon={X}
                size="sm"
                aria-label="Close"
                onPress={() => onClose()}
                testID="detail-close"
              />
            )}
          </View>
          {!roomy && actions}
        </View>

        {isBlocked ? (
          <DetailStateView loading={loading} missingMessage={missingMessage} />
        ) : (
          <ScrollView
            {...keyboardScrollProps}
            ref={scrollRef}
            scrollEnabled={scrollEnabled}
            style={styles.fill}
            stickyHeaderIndices={
              tabs.length > 0 ? [hasIntro ? 1 : 0] : undefined
            }
          >
            {hasIntro && (
              <View style={styles.intro}>
                {error && (
                  <View testID="detail-error">
                    <Banner tone="danger" title={error} />
                  </View>
                )}
                {metadata.length > 0 && (
                  <MetadataBlock
                    items={metadata}
                    columns={metadataColumns}
                    slot={slot}
                  />
                )}
                {children}
              </View>
            )}
            {active && (
              <View style={slot("tabs", styles.tabs)}>
                <Tabs
                  aria-label={`${title} sections`}
                  items={tabs}
                  value={active.value}
                  onValueChange={setTab}
                />
              </View>
            )}
            {active && (
              <View style={slot("body", styles.body)}>
                {tabs
                  .filter(
                    ({ value }) => value === active.value || visited.has(value),
                  )
                  .map(({ value, label, content }) => (
                    <TabPanel
                      key={value}
                      label={label}
                      active={value === active.value}
                    >
                      {content}
                    </TabPanel>
                  ))}
              </View>
            )}
          </ScrollView>
        )}
        {!isBlocked && footer && (
          <KeyboardStickyFooter style={slot("footer")}>
            <ActionRow>{footer}</ActionRow>
          </KeyboardStickyFooter>
        )}
      </View>
    </KeyboardSafeView>
  );
};

const DetailStateView = ({
  loading,
  missingMessage,
}: {
  loading: boolean;
  missingMessage?: string;
}) => {
  const styles = useStyles();
  return loading ? (
    <View style={styles.stateBody} testID="detail-loading">
      <Skeleton variant="text" lines={2} aria-label="Loading details" />
      <Skeleton variant="card" lines={3} />
    </View>
  ) : (
    <View style={styles.stateBody} testID="detail-missing">
      <EmptyState
        icon={FileSearch}
        title="Record not found"
        description={missingMessage ?? "It may have been removed or moved."}
      />
    </View>
  );
};

const MetadataBlock = ({
  items,
  columns,
  slot,
}: {
  items: readonly DetailMetadata[];
  columns: GridColumns;
  slot: SlotResolver<"RecordDetailView">;
}) => {
  const styles = useStyles();
  const runs: (
    | { full: true; item: DetailMetadata; i: number }
    | { full: false; items: DetailMetadata[]; i: number }
  )[] = [];
  items.forEach((item, i) => {
    const prev = runs.at(-1);
    if (item.fullWidth) runs.push({ full: true, item, i });
    else if (prev && !prev.full) prev.items.push(item);
    else runs.push({ full: false, items: [item], i });
  });
  const fact = (item: DetailMetadata, key: string) => (
    <View key={key} style={[styles.fact, item.fullWidth && styles.factFull]}>
      <Text variant="caption" tone="subtle" style={slot("metadataLabel")}>
        {item.label}
      </Text>
      {typeof item.value === "string" || typeof item.value === "number" ? (
        <Text
          tabular={!item.fullWidth}
          style={slot("metadataValue", styles.factValue)}
        >
          {item.value}
        </Text>
      ) : (
        item.value
      )}
    </View>
  );
  return (
    <View style={slot("metadata", styles.metadata)}>
      {runs.map((r) =>
        r.full ? (
          fact(r.item, `${r.i}-${r.item.label}`)
        ) : (
          <ResponsiveGrid
            key={`g-${r.i}`}
            columns={columns}
            measure="container"
          >
            {r.items.map((item, j) => fact(item, `${r.i + j}-${item.label}`))}
          </ResponsiveGrid>
        ),
      )}
    </View>
  );
};

/** Fades in when its tab is chosen. */
const TabPanel = ({
  label,
  active,
  children,
}: {
  label: string;
  active: boolean;
  children: ReactNode;
}) => {
  const styles = useStyles();
  // It is in place at first, because the page itself just arrived.
  const opacity = useToggleValue(active, {
    easing: "enter",
    duration: "normal",
  });
  return (
    <Animated.View
      role="tabpanel"
      aria-label={label}
      style={active ? { opacity } : styles.hidden}
    >
      {children}
    </Animated.View>
  );
};

const HeaderAction = ({
  action: { label, icon, ...action },
  variant,
}: {
  action: DetailAction;
  variant: ButtonProps["variant"];
}) => (
  <Button size="sm" variant={variant} {...action} leftIcon={icon}>
    {label}
  </Button>
);

const useStyles = createThemedStyles(
  ({ borders, colors, density, radii, spacing, typography }) => {
    const { space } = getDensityScale(density);
    const edge = space(spacing.xl);
    return {
      // The same shade as the drawer or sheet it usually sits in.
      root: { backgroundColor: colors.surfaceRaised },
      fill: { flex: 1, minHeight: 0 },
      header: {
        borderBottomColor: colors.border,
        borderBottomWidth: borders.width,
        gap: spacing.md,
        paddingBottom: space(spacing.lg),
        paddingHorizontal: edge,
        paddingTop: edge,
      },
      headerRow: {
        alignItems: "flex-start",
        flexDirection: "row",
        gap: spacing.sm,
      },
      headerText: { flex: 1, gap: spacing.xs, minWidth: 0 },
      titleRow: {
        alignItems: "center",
        columnGap: spacing.md,
        flexDirection: "row",
        flexWrap: "wrap",
        rowGap: spacing.xs,
      },
      title: { flexShrink: 1 },
      badges: {
        alignItems: "center",
        flexDirection: "row",
        flexWrap: "wrap",
        gap: spacing.xs,
      },
      subtitle: textSize(typography.control),
      actions: {
        alignItems: "center",
        flexDirection: "row",
        flexWrap: "wrap",
        gap: spacing.sm,
      },
      intro: {
        gap: space(spacing.lg),
        paddingHorizontal: edge,
        paddingVertical: space(spacing.lg),
      },
      metadata: { gap: space(spacing.lg) },
      fact: { gap: spacing.xxs },
      factFull: { alignSelf: "stretch" },
      factValue: { fontWeight: "500", ...textSize(typography.control) },
      stateBody: { flex: 1, gap: space(spacing.lg), padding: edge },
      tabs: {
        // It stays in view while the section scrolls under it.
        backgroundColor: colors.surfaceRaised,
        paddingHorizontal: edge,
      },
      body: { padding: edge, paddingTop: space(spacing.lg) },
      hidden: { display: "none" },
    };
  },
);
