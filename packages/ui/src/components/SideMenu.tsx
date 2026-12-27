import Search from "lucide-react-native/icons/search";
import { createContext, useContext, useId, type ReactNode } from "react";
import {
  Animated,
  Pressable,
  ScrollView,
  View,
  type GestureResponderEvent,
} from "react-native";
import { useOpenSections } from "../hooks/useOpenSections";
import { useControllableState } from "../platform/useControllableState";
import { useFocusRing, useInteraction } from "../platform/useInteraction";
import { usePresence } from "../platform/usePresence";
import { useResponsive } from "../platform/useResponsive";
import { isWeb, toElement, webProps } from "../platform/web";
import {
  splitIconStyle,
  useSlots,
  type SlotProps,
  type SlotResolver,
} from "../theme/slots";
import { createThemedStyles, useTheme } from "../theme/ThemeProvider";
import { ThemeRegion } from "../theme/ThemeRegion";
import { getDensityScale } from "../tokens/density";
import { Badge } from "./Badge";
import { Chevron } from "./Chevron";
import { Collapsible } from "./Collapsible";
import { HeightTransition } from "./HeightTransition";
import { Input } from "./Input";
import {
  getSectionBadge,
  getSectionKey,
  getSideMenuItemLabel,
  opensElsewhere,
  searchSections,
  selectSideMenuItem,
  type SideMenuItem,
  type SideMenuSection,
} from "./sideMenuModel";
import { SlotIcon } from "./SlotIcon";
import { Text } from "./Text";

type SideMenuContextValue = {
  collapsed: boolean;
  /** 1 while the labels are in full view. They fade as the menu becomes a rail. */
  labels?: Animated.Value;
};

const SideMenuContext = createContext<SideMenuContextValue>({
  collapsed: false,
});

/** The menu's labels leave and return in step with the width of the sidebar. */
export const useRailTransition = (collapsed: boolean) => {
  const { mounted, progress } = usePresence(!collapsed, {
    appear: false,
    enter: "normal",
    exit: "normal",
    easing: "standard",
    // The width needs it, and both have to keep the same time.
    native: false,
  });
  return { isRail: collapsed && !mounted, labels: progress };
};

/** Lets brand and footer content switch to an icon-only form in the rail. */
export const useSideMenu = (): { collapsed: boolean } => {
  const { collapsed } = useContext(SideMenuContext);
  return { collapsed };
};

export type SideMenuProps = SlotProps<"SideMenu"> & {
  sections: readonly SideMenuSection[];
  activeId?: string;
  onSelectItem?: (item: SideMenuItem) => void;
  /** Logo and app name. `SideMenuBrand` also handles the collapsed rail. */
  brand?: ReactNode;
  /**
   * Between the brand and the items, such as a search field. It does not scroll. The
   * icon rail hides it, and what someone typed stays.
   */
  topSlot?: ReactNode;
  /**
   * Adds a search that narrows the items, under `topSlot`. Closed groups show what it
   * finds. The icon rail hides it and shows every item.
   */
  searchable?: boolean;
  searchPlaceholder?: string;
  /** Controls the search text. Leave it out to let the menu own it. */
  searchValue?: string;
  onSearchChange?: (search: string) => void;
  /**
   * Controls which `collapsible` sections are open, by section `id` or else `title`. A
   * section you leave out follows its `defaultOpen`.
   */
  openSections?: Readonly<Record<string, boolean>>;
  /**
   * Gets every collapsible section when a person opens or closes one, and when the
   * active item moves into a closed one.
   */
  onOpenSectionsChange?: (next: Record<string, boolean>) => void;
  /**
   * Items that stay at the bottom, such as Settings and Help. They look and work like
   * the others, but the search leaves them alone.
   */
  footerItems?: readonly SideMenuItem[];
  /** Account, workspace or theme summary, pinned to the bottom. */
  footer?: ReactNode;
  /** Shows icons only. */
  collapsed?: boolean;
  /** A compact control beside the brand, such as close or collapse. */
  headerAction?: ReactNode;
  /** Keeps 44px rows at every width. Touch layouts always have them. */
  roomy?: boolean;
  /** Names the navigation landmark. */
  "aria-label"?: string;
};

/** The menu itself, filling its parent. `AppShell` places it for you. */
export const SideMenu = (props: SideMenuProps) => (
  <ThemeRegion name="menu">
    <Menu {...props} />
  </ThemeRegion>
);

const Menu = ({
  sections,
  activeId,
  onSelectItem,
  brand,
  topSlot,
  searchable = false,
  searchPlaceholder = "Search menu",
  searchValue,
  onSearchChange,
  openSections,
  onOpenSectionsChange,
  footerItems = [],
  footer,
  collapsed = false,
  headerAction,
  roomy = false,
  "aria-label": ariaLabel = "Main navigation",
  styles: slotStyles,
  style,
}: SideMenuProps) => {
  const styles = useStyles();
  const slot = useSlots("SideMenu", slotStyles);
  const { theme, density } = useTheme();
  const { row } = getDensityScale(density);
  const { touch } = useResponsive();
  const { isRail, labels } = useRailTransition(collapsed);
  const openState = useOpenSections({
    sections,
    activeId,
    openSections,
    onOpenSectionsChange,
  });
  const [search, setSearch] = useControllableState(
    searchValue,
    "",
    onSearchChange,
  );
  // Nobody can see or clear the search in the rail.
  const query = searchable && !collapsed ? search.trim() : "";
  const isSearching = query !== "";
  const shownSections = searchSections(sections, query);
  const rowHeight = roomy || touch ? row.touch : row.pointer;
  const drawItem = (item: SideMenuItem) => (
    <MenuItem
      key={item.id}
      item={item}
      active={item.id === activeId}
      collapsed={isRail}
      labels={labels}
      height={rowHeight}
      slot={slot}
      onSelect={() => selectSideMenuItem(item, onSelectItem)}
    />
  );
  return (
    <SideMenuContext.Provider value={{ collapsed: isRail, labels }}>
      <View
        style={slot(
          "root",
          [styles.menu, theme.regions?.menu && styles.menuFilled],
          style,
        )}
      >
        {(brand || headerAction) && (
          <HeightTransition step={isRail}>
            <View
              style={slot("header", [
                styles.header,
                isRail && styles.headerCollapsed,
              ])}
            >
              {brand && (
                <View style={isRail ? undefined : styles.brand}>{brand}</View>
              )}
              {headerAction}
            </View>
          </HeightTransition>
        )}
        {topSlot && (
          <Collapsible open={!collapsed}>
            <View style={slot("top", styles.top)}>{topSlot}</View>
          </Collapsible>
        )}
        {searchable && (
          <Collapsible open={!collapsed}>
            <View style={slot("search", styles.top)}>
              <Input
                size="toolbar"
                aria-label={searchPlaceholder}
                placeholder={searchPlaceholder}
                value={search}
                onChangeText={setSearch}
                leftIcon={Search}
                clearable
                autoCorrect={false}
                autoCapitalize="none"
                testID="side-menu-search"
              />
            </View>
          </Collapsible>
        )}
        <ScrollView
          role="navigation"
          aria-label={ariaLabel}
          style={styles.scroll}
          contentContainerStyle={styles.sections}
        >
          {shownSections.map((section, index) => (
            <MenuSection
              key={getSectionKey(section) ?? index}
              section={section}
              isFirst={index === 0}
              isOpen={isSearching || openState.isOpen(section)}
              canToggle={!isSearching}
              onToggle={() => openState.toggle(section)}
              collapsed={collapsed}
              rowHeight={rowHeight}
              slot={slot}
            >
              {section.items.map(drawItem)}
            </MenuSection>
          ))}
          {isSearching && shownSections.length === 0 && (
            <Text
              variant="label"
              tone="muted"
              role="status"
              style={styles.noMatches}
              testID="side-menu-no-matches"
            >
              Nothing in the menu matches.
            </Text>
          )}
        </ScrollView>
        {footerItems.length > 0 && (
          <View
            role="navigation"
            aria-label={`${ariaLabel}, more`}
            style={slot("footerItems", styles.footerItems)}
            testID="side-menu-footer-items"
          >
            {footerItems.map(drawItem)}
          </View>
        )}
        {footer && (
          <View
            style={slot("footer", [
              styles.footer,
              isRail && styles.footerCollapsed,
            ])}
          >
            {footer}
          </View>
        )}
      </View>
    </SideMenuContext.Provider>
  );
};

const MenuSection = ({
  section,
  isFirst,
  isOpen: isOpenNow,
  canToggle,
  onToggle,
  collapsed,
  rowHeight,
  slot,
  children,
}: {
  section: SideMenuSection;
  isFirst: boolean;
  isOpen: boolean;
  /** False while a search holds every group open. */
  canToggle: boolean;
  onToggle: () => void;
  collapsed: boolean;
  rowHeight: number;
  slot: SlotResolver<"SideMenu">;
  children: ReactNode;
}) => {
  const styles = useStyles();
  const { spacing } = useTheme();
  const contentId = useId();
  const { title, collapsible = false } = section;
  const badge = getSectionBadge(section);
  const canClose = collapsible && canToggle && title !== undefined;
  const isOpen = !canClose || isOpenNow;
  return (
    <View
      role="group"
      aria-label={title}
      style={slot("section", styles.section)}
    >
      {!isFirst && (
        <Collapsible open={collapsed} gap={spacing.xxs} unmountOnCollapse>
          <View style={styles.sectionDivider} />
        </Collapsible>
      )}
      {title && (
        <Collapsible open={!collapsed} gap={spacing.xxs} unmountOnCollapse>
          {canClose ? (
            <SectionButton
              title={title}
              badge={badge}
              isOpen={isOpen}
              contentId={contentId}
              height={rowHeight}
              slot={slot}
              onPress={onToggle}
            />
          ) : badge === undefined && !collapsible ? (
            <Text
              variant="caption"
              tone="subtle"
              numberOfLines={1}
              style={slot("sectionTitle", styles.sectionTitle)}
            >
              {title}
            </Text>
          ) : (
            // As tall as the button, so a search does not move the groups.
            <View
              style={[
                styles.sectionButton,
                collapsible && { minHeight: rowHeight },
              ]}
            >
              <SectionTitle title={title} badge={badge} slot={slot} />
            </View>
          )}
        </Collapsible>
      )}
      <Collapsible
        id={contentId}
        open={isOpen || collapsed}
        gap={spacing.xxs}
        styles={{ content: styles.section }}
      >
        {children}
      </Collapsible>
    </View>
  );
};

const SectionTitle = ({
  title,
  badge,
  slot,
}: {
  title: string;
  badge: string | undefined;
  slot: SlotResolver<"SideMenu">;
}) => {
  const styles = useStyles();
  return (
    <>
      <View style={styles.itemLabel}>
        <Text
          variant="caption"
          tone="subtle"
          numberOfLines={1}
          style={slot("sectionTitle", [
            styles.sectionTitle,
            styles.sectionButtonTitle,
          ])}
        >
          {title}
        </Text>
      </View>
      {badge !== undefined && (
        <Badge size="sm" dot={false}>
          {badge}
        </Badge>
      )}
    </>
  );
};

const SectionButton = ({
  title,
  badge,
  isOpen,
  contentId,
  height,
  slot,
  onPress,
}: {
  title: string;
  badge: string | undefined;
  isOpen: boolean;
  contentId: string;
  height: number;
  slot: SlotResolver<"SideMenu">;
  onPress: () => void;
}) => {
  const styles = useStyles();
  const { colors } = useTheme();
  const { hovered, pressed, focusVisible, interactionProps } = useInteraction();
  const focusRing = useFocusRing(focusVisible, -2);
  return (
    <Pressable
      {...interactionProps}
      role="button"
      aria-label={badge === undefined ? title : `${title}, ${badge}`}
      aria-expanded={isOpen}
      {...webProps({ "aria-controls": contentId })}
      onPress={onPress}
      testID={`side-menu-section-${title}`}
      style={[
        styles.sectionButton,
        { minHeight: height },
        hovered && styles.itemHovered,
        pressed && styles.itemPressed,
        focusRing,
      ]}
    >
      <SectionTitle title={title} badge={badge} slot={slot} />
      <Chevron
        open={isOpen}
        size={16}
        color={colors.textSubtle}
        style={slot("sectionChevron")}
      />
    </Pressable>
  );
};

const MenuItem = ({
  item,
  active,
  collapsed,
  labels,
  height,
  slot,
  onSelect,
}: {
  item: SideMenuItem;
  active: boolean;
  collapsed: boolean;
  labels: Animated.Value;
  height: number;
  slot: SlotResolver<"SideMenu">;
  onSelect: () => void;
}) => {
  const styles = useStyles();
  const { colors } = useTheme();
  const { hovered, pressed, focusVisible, interactionProps } = useInteraction();
  const focusRing = useFocusRing(focusVisible, -2);
  const { label, icon: Icon, badge, disabled = false, href } = item;
  const isLink = isWeb && href !== undefined && !disabled;
  const tone = disabled
    ? colors.textSubtle
    : active
      ? colors.accentText
      : hovered
        ? colors.text
        : colors.textMuted;
  const labelStyle = slot(["itemLabel", active && "itemLabelActive"], {
    color: tone,
  });
  const { color: ink } = splitIconStyle(labelStyle, tone);
  const itemStyle = slot(
    ["item", hovered && !disabled && "itemHovered", active && "itemActive"],
    [
      styles.item,
      { height },
      collapsed && styles.itemCollapsed,
      !disabled && hovered && styles.itemHovered,
      !disabled && pressed && styles.itemPressed,
      active && styles.itemActive,
      disabled && styles.itemDisabled,
      focusRing,
    ],
  );

  const press = (event: GestureResponderEvent) => {
    if (isLink) {
      if (opensElsewhere(event as object)) return;
      event.preventDefault();
    }
    onSelect();
  };

  return (
    <Pressable
      {...interactionProps}
      {...webProps({ "aria-current": active ? "page" : undefined })}
      {...(isLink ? { href } : {})}
      // The rail hides labels, so the browser shows them on hover.
      ref={(node) => {
        const element = toElement(node);
        if (element) element.title = collapsed ? label : "";
      }}
      role={isLink ? "link" : "button"}
      aria-label={getSideMenuItemLabel(item)}
      accessibilityState={{ selected: active, disabled }}
      disabled={disabled}
      onPress={press}
      testID={`side-menu-item-${item.id}`}
      style={itemStyle}
    >
      {Icon ? (
        <SlotIcon
          icon={Icon}
          size={18}
          color={tone}
          strokeWidth={1.75}
          // It follows a custom label color.
          style={slot(["itemIcon", active && "itemIconActive"], { color: ink })}
        />
      ) : (
        collapsed && (
          <Text variant="label" style={labelStyle}>
            {label.charAt(0).toUpperCase()}
          </Text>
        )
      )}
      {!collapsed && (
        <Animated.View style={[styles.itemLabel, { opacity: labels }]}>
          <Text variant="label" numberOfLines={1} style={labelStyle}>
            {label}
          </Text>
        </Animated.View>
      )}
      {badge !== undefined &&
        (collapsed ? (
          <View style={styles.badgeDot} />
        ) : (
          <Animated.View style={{ opacity: labels }}>
            <Badge size="sm" tone={active ? "accent" : "neutral"}>
              {String(badge)}
            </Badge>
          </Animated.View>
        ))}
    </Pressable>
  );
};

export type SideMenuBrandProps = SlotProps<"SideMenuBrand"> & {
  /** Logo, about 24px. The rail shows only this. */
  mark: ReactNode;
  name: string;
  subtitle?: string;
};

export const SideMenuBrand = ({
  mark,
  name,
  subtitle,
  styles: slotStyles,
  style,
}: SideMenuBrandProps) => {
  const styles = useStyles();
  const slot = useSlots("SideMenuBrand", slotStyles);
  const { collapsed, labels } = useContext(SideMenuContext);
  return (
    <View style={slot("root", styles.brandRow, style)}>
      {mark}
      {!collapsed && (
        <Animated.View
          style={[styles.brandText, labels && { opacity: labels }]}
        >
          <Text
            variant="section"
            numberOfLines={1}
            style={slot("name", styles.brandName)}
          >
            {name}
          </Text>
          {subtitle && (
            <Text
              variant="caption"
              tone="subtle"
              numberOfLines={1}
              style={slot("subtitle")}
            >
              {subtitle}
            </Text>
          )}
        </Animated.View>
      )}
    </View>
  );
};

const useStyles = createThemedStyles(
  ({ borders, colors, density, radii, spacing, typography }) => {
    const { bar, space } = getDensityScale(density);
    return {
      menu: { flex: 1 },
      menuFilled: { backgroundColor: colors.surface },
      header: {
        alignItems: "center",
        flexDirection: "row",
        gap: spacing.sm,
        minHeight: bar,
        paddingLeft: spacing.xl,
        paddingRight: spacing.sm,
        paddingVertical: spacing.sm,
      },
      headerCollapsed: {
        flexDirection: "column",
        paddingLeft: 0,
        paddingRight: 0,
        paddingTop: spacing.lg,
      },
      brand: { flex: 1, minWidth: 0 },
      brandRow: { alignItems: "center", flexDirection: "row", gap: 10 },
      brandText: { flex: 1, minWidth: 0 },
      brandName: {
        letterSpacing: -0.3,
        // Larger type needs more room, or its tall letters lose their tops.
        lineHeight: Math.max(
          20,
          Math.round(typography.section.fontSize * 1.25),
        ),
      },
      top: { paddingBottom: spacing.sm, paddingHorizontal: spacing.md },
      scroll: { flex: 1 },
      sections: {
        gap: space(spacing.lg),
        paddingHorizontal: spacing.md,
        paddingVertical: spacing.sm,
      },
      section: { gap: spacing.xxs },
      sectionDivider: {
        borderTopColor: colors.border,
        borderTopWidth: borders.width,
        height: space(spacing.lg),
      },
      sectionButton: {
        alignItems: "center",
        borderRadius: radii.md,
        flexDirection: "row",
        gap: spacing.sm,
        paddingRight: spacing.md,
      },
      sectionButtonTitle: { paddingBottom: 0 },
      sectionTitle: {
        fontSize: 11,
        fontWeight: "600",
        letterSpacing: 0.6,
        paddingBottom: spacing.xs,
        paddingHorizontal: spacing.md,
        textTransform: "uppercase",
      },
      item: {
        alignItems: "center",
        borderRadius: radii.md,
        flexDirection: "row",
        gap: 10,
        paddingHorizontal: spacing.md,
      },
      itemCollapsed: { justifyContent: "center", paddingHorizontal: 0 },
      itemHovered: { backgroundColor: colors.surfaceHover },
      itemPressed: { backgroundColor: colors.surfacePressed },
      itemActive: { backgroundColor: colors.accentSoft },
      itemDisabled: { opacity: 0.6 },
      itemLabel: { flex: 1, minWidth: 0 },
      badgeDot: {
        backgroundColor: colors.accent,
        borderRadius: radii.full,
        height: 6,
        position: "absolute",
        right: 6,
        top: 6,
        width: 6,
      },
      noMatches: { fontWeight: "400", paddingHorizontal: spacing.md },
      footerItems: {
        borderTopColor: colors.border,
        borderTopWidth: borders.width,
        gap: spacing.xxs,
        paddingHorizontal: spacing.md,
        paddingVertical: spacing.sm,
      },
      footer: {
        borderTopColor: colors.border,
        borderTopWidth: borders.width,
        paddingHorizontal: spacing.xl,
        paddingVertical: space(spacing.md),
      },
      footerCollapsed: {
        alignItems: "center",
        overflow: "hidden",
        paddingHorizontal: 0,
      },
    };
  },
);
