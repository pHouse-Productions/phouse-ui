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
import { orderActions, splitActions, type MenuAction } from "./actionModel";
import { Badge, type BadgeProps } from "./Badge";
import { Banner } from "./Banner";
import { Breadcrumbs, type Breadcrumb } from "./Breadcrumbs";
import { Button, type ButtonProps } from "./Button";
import { useContentExpand } from "./drawerExpand";
import { EmptyState } from "./EmptyState";
import { isMarkdownField } from "./fieldFormat";
import {
  AiActionButton,
  HeaderSubtitle,
  HeaderTitle,
  type AiHeaderAction,
} from "./headerParts";
import type { IconComponent } from "./icon";
import { IconButton } from "./IconButton";
import { MarkdownView } from "./MarkdownView";
import { ActionRow } from "./overlayParts";
import {
  ResponsiveGrid,
  useOwnWidth,
  type GridColumns,
} from "./ResponsiveGrid";
import { Skeleton } from "./Skeleton";
import { Tabs } from "./Tabs";
import { Text } from "./Text";

export type DetailBadge = {
  label: string;
  tone?: StatusTone;
  dot?: boolean;
  variant?: BadgeProps["variant"];
  icon?: IconComponent;
};
export type DetailAction = {
  label: string;
  /** Overrides the label for screen readers when it lacks context. */
  "aria-label"?: string;
  /** One line under the label while the action is in "More". */
  description?: string;
  onPress?: () => void;
  href?: string;
  icon?: IconComponent;
  variant?: ButtonProps["variant"];
  /** Higher comes first when narrow headers pick one inline action. Defaults to 0. */
  priority?: number;
  /** Deletes or cannot be undone. Goes last in "More", in the danger color. */
  destructive?: boolean;
  loading?: boolean;
  disabled?: boolean;
  testID?: string;
};
export type DetailMetadata = {
  label: string;
  value: ReactNode;
  /** Spans all columns. On by default for Markdown. */
  fullWidth?: boolean;
  /**
   * The field in `schema`. Text shows as Markdown when that field has
   * `.meta({ markdown: true })`.
   */
  name?: string;
  /** Shows text as Markdown without a `schema`. */
  format?: "markdown";
};

export type DetailTab<Value extends string = string> = {
  value: Value;
  label: string;
  count?: number;
  /** A number or short words beside the label, such as "2 of 5". Wins over `count`. */
  badge?: number | string;
  content: ReactNode;
};

export type RecordDetailViewProps<Tab extends string = string> =
  SlotProps<"RecordDetailView"> &
    // In a side `Drawer` the button is on unless `expandable` is false.
    DrawerExpandProps & {
      title?: string;
      subtitle?: string;
      /**
       * Makes the subtitle a link, such as to the record's client. A real link on the web,
       * where a plain click still runs `onSubtitlePress`. iOS and Android need
       * `onSubtitlePress`.
       */
      subtitleHref?: string;
      onSubtitlePress?: () => void;
      /** The way to this record, above the title. Leave the record itself out. */
      breadcrumbs?: readonly Breadcrumb[];
      status?: DetailBadge;
      badge?: DetailBadge;
      badges?: readonly DetailBadge[];
      /** Opens your assistant. Stays on the header row and never moves into "More". */
      aiAction?: AiHeaderAction;
      /** The one main action. */
      primaryAction?: DetailAction;
      secondaryActions?: readonly DetailAction[];
      /** Rare or risky actions, behind a "More actions" button. */
      overflowActions?: readonly DetailAction[];
      /**
       * Optional non-action custom content rendered below the top header row.
       * Do not pass action buttons here; use `aiAction`, `primaryAction`,
       * `secondaryActions`, or `overflowActions` instead.
       */
      headerExtra?: ReactNode;
      /**
       * Optional leading header control rendered before the back button and title,
       * such as an `AppShellMenuButton` on phone root detail views.
       */
      leading?: ReactNode;
      onBack?: () => void;
      onClose?: () => void;
      metadata?: readonly DetailMetadata[];
      /** The record's Zod schema. It says which `metadata` with a `name` is Markdown. */
      schema?: unknown;
      /** Columns by the view's own width, so a drawer gets fewer. */
      metadataColumns?: GridColumns;
      tabs?: readonly DetailTab<Tab>[];
      /** Controls the open tab. Leave it out to let the view own it. */
      tab?: Tab;
      defaultTab?: Tab;
      onTabChange?: (tab: Tab) => void;
      /**
       * Keeps only the open tab mounted. By default a visited tab stays, so an unsaved
       * edit survives a look elsewhere.
       */
      unmountInactiveTabs?: boolean;
      loading?: boolean;
      missing?: boolean;
      missingMessage?: string;
      error?: string;
      /** Adds a "Try again" button to the `error`. */
      onRetry?: () => void;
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
  subtitleHref,
  onSubtitlePress,
  breadcrumbs = [],
  status,
  badge,
  badges = [],
  aiAction,
  primaryAction,
  secondaryActions = [],
  overflowActions = [],
  headerExtra,
  leading,
  onBack,
  onClose,
  metadata = [],
  schema,
  metadataColumns = { sm: 2, md: 3, lg: 4 },
  tabs = [],
  tab: controlledTab,
  defaultTab,
  onTabChange,
  unmountInactiveTabs = false,
  loading = false,
  missing = false,
  missingMessage,
  error,
  onRetry,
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
  const { inline, menu } = resolveDetailActions({
    primaryAction,
    secondaryActions,
    overflowActions,
    roomy,
  });
  const hasLeading =
    leading !== undefined &&
    leading !== null &&
    leading !== false &&
    leading !== "";
  const hasHeaderExtra =
    headerExtra !== undefined &&
    headerExtra !== null &&
    headerExtra !== false &&
    headerExtra !== "";
  const badgeStrip = !isBlocked && allBadges.length > 0 && (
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
  );
  const hasIntro = Boolean(error) || metadata.length > 0 || Boolean(children);

  return (
    <KeyboardSafeView
      scrollable={false}
      style={slot("root", styles.root, style)}
    >
      <View style={styles.fill} onLayout={onLayout} testID="record-detail">
        <View
          style={slot("header", [
            styles.header,
            !roomy && styles.headerCompact,
          ])}
          testID="detail-header"
        >
          {breadcrumbs.length > 0 && (
            <Breadcrumbs items={breadcrumbs} slot={slot} />
          )}
          <View
            style={[styles.headerRow, !roomy && styles.headerRowCompact]}
            testID="detail-header-row"
          >
            <View
              style={[
                styles.headerMain,
                roomy ? styles.headerMainRoomy : styles.headerMainCompact,
              ]}
            >
              <View
                style={[
                  styles.titleGroup,
                  roomy ? styles.titleGroupRoomy : styles.titleGroupCompact,
                ]}
              >
                {leading}
                {onBack && (
                  <IconButton
                    icon={ArrowLeft}
                    size="sm"
                    aria-label="Back"
                    onPress={() => onBack()}
                    style={!hasLeading && styles.backButton}
                    testID="detail-back"
                  />
                )}
                <View
                  style={[styles.titleRow, !roomy && styles.titleRowCompact]}
                >
                  {loading && !title ? (
                    <Skeleton variant="text" lines={1} width="55%" />
                  ) : (
                    <HeaderTitle
                      level={2}
                      lines={roomy ? undefined : 1}
                      style={slot("title", [
                        styles.title,
                        !roomy && styles.titleCompact,
                      ])}
                      testID="detail-title"
                    >
                      {title}
                    </HeaderTitle>
                  )}
                  {roomy && badgeStrip}
                </View>
              </View>
              {!isBlocked &&
                (aiAction || inline.length > 0 || menu.length > 0) && (
                  <View
                    style={[
                      styles.actionGroup,
                      roomy
                        ? styles.actionGroupRoomy
                        : styles.actionGroupCompact,
                    ]}
                  >
                    {(aiAction || inline.length > 0) && (
                      <View
                        role="group"
                        aria-label="Actions"
                        style={slot("actions", [
                          styles.actions,
                          !roomy && styles.actionsCompact,
                        ])}
                        testID="detail-actions"
                      >
                        {aiAction && (
                          <AiActionButton
                            action={aiAction}
                            compact={!roomy}
                            size="sm"
                            defaultTestID="detail-ai"
                            style={slot("aiAction")}
                          />
                        )}
                        {inline.map(({ action, defaultVariant }, i) => (
                          <DetailActionButton
                            key={`${i}-${action.label}`}
                            action={action}
                            defaultVariant={defaultVariant}
                            compact={!roomy}
                          />
                        ))}
                      </View>
                    )}
                    {menu.length > 0 && (
                      <ActionMenu
                        actions={menu}
                        size="sm"
                        testID="detail-more"
                        styles={{
                          popover: slot("menu"),
                          item: slot("menuItem"),
                          itemLabel: slot("menuItemLabel"),
                        }}
                      />
                    )}
                  </View>
                )}
            </View>
            {(expandButton || onClose) && (
              <View
                style={[
                  styles.windowControls,
                  !roomy && styles.windowControlsCompact,
                ]}
              >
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
            )}
          </View>
          {!roomy && badgeStrip}
          {subtitle && !loading && (
            <HeaderSubtitle
              href={subtitleHref}
              onPress={onSubtitlePress}
              slot={slot}
              base={styles.subtitle}
              testID="detail-subtitle-link"
            >
              {subtitle}
            </HeaderSubtitle>
          )}
          {!isBlocked && hasHeaderExtra && (
            <View style={styles.headerExtra} testID="detail-header-extra">
              {headerExtra}
            </View>
          )}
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
                    <Banner
                      tone="danger"
                      title={error}
                      action={
                        onRetry && (
                          <Button
                            size="sm"
                            variant="outline"
                            onPress={() => onRetry()}
                            testID="detail-retry"
                          >
                            Try again
                          </Button>
                        )
                      }
                    />
                  </View>
                )}
                {metadata.length > 0 && (
                  <MetadataBlock
                    items={metadata}
                    schema={schema}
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
                    ({ value }) =>
                      value === active.value ||
                      (!unmountInactiveTabs && visited.has(value)),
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

const isMarkdownItem = (schema: unknown, item: DetailMetadata): boolean =>
  typeof item.value === "string" &&
  (item.format === "markdown" ||
    (item.name !== undefined && isMarkdownField(schema, item.name)));

/** Markdown needs the room, so it takes the full width unless told otherwise. */
const toMarkdownItem = (item: DetailMetadata): DetailMetadata => {
  const { value, fullWidth = true } = item;
  return typeof value === "string" && value.trim() !== ""
    ? { ...item, fullWidth, value: <MarkdownView value={value} /> }
    : { ...item, fullWidth, value: "—" };
};

const MetadataBlock = ({
  items,
  schema,
  columns,
  slot,
}: {
  items: readonly DetailMetadata[];
  schema: unknown;
  columns: GridColumns;
  slot: SlotResolver<"RecordDetailView">;
}) => {
  const styles = useStyles();
  const runs: (
    | { full: true; item: DetailMetadata; i: number }
    | { full: false; items: DetailMetadata[]; i: number }
  )[] = [];
  items.forEach((given, i) => {
    const item = isMarkdownItem(schema, given) ? toMarkdownItem(given) : given;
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

type IndexedDetailAction = MenuAction & { detail: DetailAction };
type InlineDetailAction = {
  action: DetailAction;
  defaultVariant: ButtonProps["variant"];
};

const toIndexedAction = (
  action: DetailAction,
  source: "primary" | "secondary" | "overflow",
  index: number,
): IndexedDetailAction => ({
  id: `${source}-${index}-${action.label}`,
  label: action.label,
  "aria-label": action["aria-label"],
  description: action.description,
  icon: action.icon,
  priority: action.priority,
  destructive: Boolean(action.destructive || action.variant === "danger"),
  disabled: Boolean(action.disabled || action.loading),
  testID: action.testID,
  onPress: () => {
    if (action.onPress) action.onPress();
    else if (action.href) getBrowserWindow()?.location.assign(action.href);
  },
  detail: action,
});

// Clear priority after sorting so ActionMenu keeps the exact order passed in
// (demoted actions ahead of overflowActions, destructive items last).
const toMenuAction = ({
  detail: _detail,
  priority: _priority,
  ...action
}: IndexedDetailAction): MenuAction => action;

const resolveDetailActions = ({
  primaryAction,
  secondaryActions,
  overflowActions,
  roomy,
}: {
  primaryAction?: DetailAction;
  secondaryActions: readonly DetailAction[];
  overflowActions: readonly DetailAction[];
  roomy: boolean;
}): { inline: InlineDetailAction[]; menu: MenuAction[] } => {
  const overflowWrapped = overflowActions.map((action, index) =>
    toIndexedAction(action, "overflow", index),
  );
  if (roomy) {
    return {
      inline: [
        ...secondaryActions.map((action) => ({
          action,
          defaultVariant: "outline" as const,
        })),
        ...(primaryAction
          ? [{ action: primaryAction, defaultVariant: "primary" as const }]
          : []),
      ],
      menu: orderActions(overflowWrapped).map(toMenuAction),
    };
  }
  const secondaryWrapped = secondaryActions.map((action, index) =>
    toIndexedAction(action, "secondary", index),
  );
  if (primaryAction?.icon) {
    return {
      inline: [{ action: primaryAction, defaultVariant: "primary" }],
      menu: [
        ...orderActions(secondaryWrapped),
        ...orderActions(overflowWrapped),
      ].map(toMenuAction),
    };
  }
  // On narrow widths, keep only icon actions inline so text buttons never
  // starve the title; demote iconless actions ahead of overflowActions.
  const demotedPrimary = primaryAction
    ? [toIndexedAction(primaryAction, "primary", 0)]
    : [];
  const iconSecondary = secondaryWrapped.filter((item) => Boolean(item.icon));
  const { inline: promoted } = splitActions(iconSecondary, 1);
  const promotedSet = new Set(promoted);
  const demotedSecondary = orderActions(
    secondaryWrapped.filter((item) => !promotedSet.has(item)),
  );
  return {
    inline: promoted.map((item) => ({
      action: item.detail,
      defaultVariant: "outline",
    })),
    menu: [
      ...demotedPrimary,
      ...demotedSecondary,
      ...orderActions(overflowWrapped),
    ].map(toMenuAction),
  };
};

const DetailActionButton = ({
  action: {
    label,
    "aria-label": ariaLabel = label,
    description: _description,
    icon,
    variant,
    destructive,
    priority: _priority,
    ...action
  },
  defaultVariant,
  compact,
}: {
  action: DetailAction;
  defaultVariant: ButtonProps["variant"];
  compact: boolean;
}) => {
  const resolvedVariant = variant ?? (destructive ? "danger" : defaultVariant);
  return compact && icon ? (
    <IconButton
      size="sm"
      variant={resolvedVariant}
      icon={icon}
      aria-label={ariaLabel}
      title={label}
      {...action}
    />
  ) : (
    <Button
      size="sm"
      variant={resolvedVariant}
      leftIcon={icon}
      aria-label={ariaLabel}
      {...action}
    >
      {label}
    </Button>
  );
};

const useStyles = createThemedStyles(
  ({ borders, colors, density, spacing, typography }) => {
    const { space } = getDensityScale(density);
    const edge = space(spacing.xl);
    return {
      // The same shade as the drawer or sheet it usually sits in.
      root: { backgroundColor: colors.surfaceRaised },
      fill: { flex: 1, minHeight: 0 },
      header: {
        borderBottomColor: colors.border,
        borderBottomWidth: borders.width,
        gap: spacing.xs,
        paddingBottom: space(spacing.lg),
        paddingHorizontal: edge,
        paddingTop: edge,
      },
      headerCompact: {
        gap: spacing.sm,
        paddingBottom: space(spacing.md),
        paddingTop: space(spacing.md),
      },
      headerRow: {
        alignItems: "center",
        flexDirection: "row",
        gap: spacing.sm,
      },
      headerRowCompact: { gap: spacing.xs },
      headerMain: {
        alignItems: "center",
        flex: 1,
        flexDirection: "row",
        minWidth: 0,
      },
      headerMainRoomy: {
        columnGap: spacing.sm,
        flexWrap: "wrap",
        rowGap: spacing.sm,
      },
      headerMainCompact: { flexWrap: "nowrap", gap: spacing.xs },
      titleGroup: {
        alignItems: "center",
        flexDirection: "row",
        flexGrow: 1,
        flexShrink: 1,
        gap: spacing.sm,
      },
      titleGroupRoomy: { flexBasis: 220, minWidth: 220 },
      titleGroupCompact: { gap: spacing.xs, minWidth: 0 },
      backButton: { marginLeft: -spacing.sm },
      titleRow: {
        alignItems: "center",
        columnGap: spacing.md,
        flex: 1,
        flexDirection: "row",
        flexWrap: "wrap",
        rowGap: spacing.xs,
      },
      titleRowCompact: { flexWrap: "nowrap", minWidth: 0 },
      title: { flexShrink: 1 },
      titleCompact: {
        fontSize: Math.min(typography.title.fontSize, 20),
        lineHeight: Math.min(typography.title.lineHeight, 26),
      },
      badges: {
        alignItems: "center",
        flexDirection: "row",
        flexWrap: "wrap",
        gap: spacing.xs,
      },
      subtitle: textSize(typography.control),
      actionGroup: {
        alignItems: "center",
        flexDirection: "row",
        gap: spacing.sm,
        maxWidth: "100%",
      },
      actionGroupRoomy: { flexShrink: 1, flexWrap: "wrap" },
      actionGroupCompact: {
        flexShrink: 0,
        flexWrap: "nowrap",
        gap: spacing.xs,
      },
      actions: {
        alignItems: "center",
        flexDirection: "row",
        flexShrink: 1,
        flexWrap: "wrap",
        gap: spacing.sm,
        maxWidth: "100%",
      },
      actionsCompact: { flexShrink: 0, flexWrap: "nowrap", gap: spacing.xs },
      windowControls: {
        alignItems: "center",
        flexDirection: "row",
        flexShrink: 0,
        gap: spacing.sm,
      },
      windowControlsCompact: { gap: spacing.xs },
      headerExtra: {
        alignItems: "center",
        flexDirection: "row",
        flexWrap: "wrap",
        gap: spacing.sm,
        paddingTop: spacing.xs,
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
