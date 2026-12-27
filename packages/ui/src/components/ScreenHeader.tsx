import ArrowLeft from "lucide-react-native/icons/arrow-left";
import Sparkles from "lucide-react-native/icons/sparkles";
import X from "lucide-react-native/icons/x";
import { useEffect, useEffectEvent, useRef, type ReactNode } from "react";
import { View, type TextInstance } from "react-native";
import { useBreakpoint } from "../platform/useResponsive";
import { toElement } from "../platform/web";
import { useSlots, type SlotProps } from "../theme/slots";
import { createThemedStyles } from "../theme/ThemeProvider";
import { ThemeRegion } from "../theme/ThemeRegion";
import { getDensityScale } from "../tokens/density";
import { textSize } from "../tokens/scales";
import type { ThemeRegionName } from "../tokens/theme";
import { ActionMenu } from "./ActionMenu";
import { splitActions, type HeaderAction } from "./actionModel";
import { Badge } from "./Badge";
import { Breadcrumbs, type Breadcrumb } from "./Breadcrumbs";
import { Button } from "./Button";
import { IconButton } from "./IconButton";
import { useOwnWidth } from "./ResponsiveGrid";
import { Heading, Text } from "./Text";

type MaxSlots = { phone?: number; tablet?: number; desktop?: number };
const defaultMaxSlots = { phone: 1, tablet: 3, desktop: 4 };

export type ScreenHeaderProps = SlotProps<"ScreenHeader"> & {
  title: string;
  /** Lines before the title is cut off. Defaults to 1. Phones often need 2. */
  titleNumberOfLines?: number;
  /** How many records there are, in a small badge beside the title. */
  count?: number;
  subtitle?: string;
  /**
   * What phones do with the subtitle. `line` (default) keeps it to one line, `full`
   * shows it all and `hidden` leaves it out.
   */
  phoneSubtitle?: "line" | "full" | "hidden";
  /** Screen readers say the subtitle when it changes, such as a live total. */
  announceSubtitle?: boolean;
  /**
   * Before the title and the back button, such as an `AppShellMenuButton`. It may draw
   * nothing.
   */
  leading?: ReactNode;
  /** The way to this screen, above the title. Leave the screen itself out. */
  breadcrumbs?: readonly Breadcrumb[];
  /** Shows a back button. Pass a label to say where it goes. */
  back?: (() => void) | { label?: string; onPress: () => void };
  /** `close` draws an × named "Close", for a pane or sheet. Defaults to `back`. */
  backIcon?: "back" | "close";
  /** Status beside the title. */
  badges?: ReactNode;
  /**
   * Where `badges` and `count` go. `inline` (default) is beside the title. `below` is a
   * line under it, and `auto` goes there when the header is narrow.
   */
  badgesPosition?: "inline" | "below" | "auto";
  /** The ones with the highest `priority` are buttons. "More" has the rest. */
  actions?: readonly HeaderAction[];
  /** Opens your assistant. It never moves into "More". */
  aiAction?: Omit<HeaderAction, "priority" | "destructive">;
  /**
   * How many actions are buttons, besides "More" and the assistant. Defaults to 1
   * on phones, 3 on tablets and 4 on wide screens. The header's own width decides,
   * so it shows fewer beside an open panel.
   */
  maxSlots?: number | MaxSlots;
  /** Document outline level. Defaults to 1. */
  level?: 1 | 2;
  /** Draws the header in one of the theme's regions, such as a dark top bar. */
  region?: ThemeRegionName;
};

/** Below this, buttons show only their icons. */
const compactWidth = 560;
/** A window from 960px, without its page margins. */
const roomyWidth = 880;

/** What the screen is, how to leave it, and what a person can do here. */
export const ScreenHeader = (props: ScreenHeaderProps) =>
  props.region ? (
    <ThemeRegion name={props.region}>
      <Header {...props} />
    </ThemeRegion>
  ) : (
    <Header {...props} />
  );

const Header = ({
  title,
  titleNumberOfLines = 1,
  count,
  subtitle,
  phoneSubtitle = "line",
  announceSubtitle = false,
  leading,
  breadcrumbs = [],
  back,
  backIcon = "back",
  badges,
  badgesPosition = "inline",
  actions = [],
  aiAction,
  maxSlots,
  level = 1,
  region,
  styles: slotStyles,
  style,
}: ScreenHeaderProps) => {
  const styles = useStyles();
  const slot = useSlots("ScreenHeader", slotStyles);
  // Beside an open panel, a header is much narrower than the window.
  const { width, onLayout } = useOwnWidth();
  const isCompact = useBreakpoint().isCompact || width < compactWidth;
  const size = isCompact ? "phone" : width < roomyWidth ? "tablet" : "desktop";
  const slots =
    typeof maxSlots === "number"
      ? maxSlots
      : (maxSlots?.[size] ?? defaultMaxSlots[size]);
  const { inline, overflow } = splitActions(actions, slots);
  const backAction = typeof back === "function" ? { onPress: back } : back;
  const hasActions = actions.length > 0 || aiAction !== undefined;
  const isBelow =
    badgesPosition === "below" || (badgesPosition === "auto" && isCompact);
  const status = (badges || count !== undefined) && (
    <View
      style={slot("badges", [styles.badges, isBelow && styles.badgesBelow])}
      testID="header-badges"
    >
      {count !== undefined && (
        <Badge dot={false}>{count.toLocaleString("en")}</Badge>
      )}
      {badges}
    </View>
  );
  const words = subtitle && !(isCompact && phoneSubtitle === "hidden") && (
    <Text
      tone="muted"
      numberOfLines={isCompact && phoneSubtitle === "line" ? 1 : undefined}
      style={slot("subtitle", [
        styles.subtitle,
        isCompact && styles.subtitleCompact,
      ])}
    >
      {subtitle}
    </Text>
  );

  return (
    <View
      style={slot("root", [styles.root, region && styles.inRegion], style)}
      onLayout={onLayout}
      testID="screen-header"
    >
      {breadcrumbs.length > 0 && (
        <Breadcrumbs items={breadcrumbs} slot={slot} />
      )}
      <View style={slot("bar", styles.bar)}>
        <View
          style={[styles.titleGroup, isCompact && styles.titleGroupCompact]}
        >
          {leading}
          {backAction && (
            <IconButton
              icon={backIcon === "close" ? X : ArrowLeft}
              aria-label={
                backAction.label ?? (backIcon === "close" ? "Close" : "Back")
              }
              onPress={() => backAction.onPress()}
              style={slot("backButton", styles.backButton)}
              testID="header-back"
            />
          )}
          <Title
            level={level}
            lines={titleNumberOfLines}
            style={slot("title", isCompact && styles.titleCompact)}
          >
            {title}
          </Title>
          {!isBelow && status}
        </View>
        {hasActions && (
          <View
            role="group"
            aria-label="Actions"
            style={slot("actions", styles.actions)}
          >
            {aiAction && (
              <AiButton
                action={aiAction}
                compact={isCompact}
                style={slot("aiAction")}
              />
            )}
            {inline.map((action, index) => (
              <InlineAction
                key={action.id}
                action={action}
                variant={
                  action.variant ??
                  (action.destructive
                    ? "danger"
                    : index === 0
                      ? "primary"
                      : "outline")
                }
                compact={isCompact}
              />
            ))}
            <ActionMenu
              actions={overflow}
              variant="outline"
              testID="header-more"
            />
          </View>
        )}
      </View>
      {isBelow && status}
      {announceSubtitle ? (
        // It has to be there before the words change, or nobody hears them.
        <View aria-live="polite" testID="header-live">
          {words}
        </View>
      ) : (
        words
      )}
    </View>
  );
};

/** One line by default. A browser shows the full title on hover when it is cut off. */
const Title = ({
  level,
  lines,
  style,
  children,
}: {
  level: 1 | 2;
  lines: number;
  style: Parameters<typeof Heading>[0]["style"];
  children: string;
}) => {
  const styles = useStyles();
  const ref = useRef<TextInstance>(null);
  const updateTooltip = useEffectEvent(() => {
    const element = toElement(ref.current);
    if (!element) return;
    const isCut =
      element.scrollWidth > element.clientWidth ||
      // Large type can stick out of its own line a little.
      (lines > 1 && element.scrollHeight > element.clientHeight + 4);
    if (isCut) element.title = children;
    else element.removeAttribute("title");
  });
  useEffect(() => updateTooltip(), [children, lines]);
  return (
    <Heading
      ref={ref}
      level={level}
      variant="title"
      numberOfLines={lines}
      aria-label={children}
      onLayout={() => updateTooltip()}
      style={[styles.title, style]}
      testID="header-title"
    >
      {children}
    </Heading>
  );
};

/** Phones have no room for words, so an action with an icon shows only that. */
const InlineAction = ({
  action,
  variant,
  compact,
}: {
  action: HeaderAction;
  variant: NonNullable<HeaderAction["variant"]>;
  compact: boolean;
}) => {
  const { label, icon, onPress, loading, disabled } = action;
  const shared = {
    variant,
    onPress: () => onPress(),
    loading,
    disabled,
    testID: action.testID ?? `header-action-${action.id}`,
  };
  return compact && icon ? (
    <IconButton {...shared} icon={icon} aria-label={label} />
  ) : (
    <Button {...shared} leftIcon={icon}>
      {label}
    </Button>
  );
};

const AiButton = ({
  action: { label, icon = Sparkles, variant = "secondary", ...action },
  compact,
  style,
}: {
  action: NonNullable<ScreenHeaderProps["aiAction"]>;
  compact: boolean;
  style: ScreenHeaderProps["style"];
}) => {
  const shared = {
    variant,
    onPress: () => action.onPress(),
    loading: action.loading,
    disabled: action.disabled,
    testID: action.testID ?? "header-ai",
    style,
  };
  return compact ? (
    <IconButton {...shared} icon={icon} aria-label={label} />
  ) : (
    <Button {...shared} leftIcon={icon}>
      {label}
    </Button>
  );
};

const useStyles = createThemedStyles(
  ({ borders, colors, density, spacing, typography }) => {
    const { space } = getDensityScale(density);
    return {
      root: { alignSelf: "stretch", gap: spacing.xs },
      inRegion: {
        backgroundColor: colors.surface,
        borderBottomColor: colors.border,
        borderBottomWidth: borders.width,
        paddingHorizontal: space(spacing.lg),
        paddingVertical: space(spacing.md),
      },
      bar: {
        alignItems: "center",
        columnGap: spacing.lg,
        flexDirection: "row",
        flexWrap: "wrap",
        rowGap: spacing.sm,
      },
      backButton: { marginHorizontal: -spacing.sm },
      titleGroup: {
        alignItems: "center",
        // With less room than this, the actions move to a line of their own.
        flexBasis: 300,
        flexDirection: "row",
        flexGrow: 1,
        flexShrink: 1,
        gap: spacing.md,
        minWidth: 0,
      },
      titleGroupCompact: { flexBasis: 150, gap: spacing.sm },
      title: { flexShrink: 1 },
      // The largest theme titles leave room for a few letters otherwise.
      titleCompact: {
        fontSize: Math.min(typography.title.fontSize, 24),
        lineHeight: Math.min(typography.title.lineHeight, 32),
      },
      badges: {
        alignItems: "center",
        flexDirection: "row",
        flexShrink: 0,
        flexWrap: "wrap",
        gap: spacing.sm,
      },
      badgesBelow: { paddingVertical: spacing.xxs },
      actions: {
        alignItems: "center",
        flexDirection: "row",
        flexShrink: 0,
        flexWrap: "wrap",
        gap: spacing.sm,
        marginLeft: "auto",
        maxWidth: "100%",
      },
      subtitle: textSize(typography.control),
      subtitleCompact: textSize(typography.label),
    };
  },
);
