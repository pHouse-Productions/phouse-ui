import Check from "lucide-react-native/icons/check";
import ListFilter from "lucide-react-native/icons/list-filter";
import X from "lucide-react-native/icons/x";
import { useRef, type ReactNode } from "react";
import {
  Pressable,
  View,
  type PressableProps,
  type StyleProp,
  type ViewInstance,
  type ViewStyle,
} from "react-native";
import { isWeb, noOutline, webProps } from "../platform/web";
import { useFocusRing, useInteraction } from "../platform/useInteraction";
import { useCssTransition } from "../platform/useMotion";
import { useResponsive } from "../platform/useResponsive";
import { useWebTitle } from "../platform/useWebTitle";
import { splitIconStyle, type SlotResolver } from "../theme/slots";
import { createThemedStyles, useTheme } from "../theme/ThemeProvider";
import { getDensityScale } from "../tokens/density";
import { getChipHeight } from "../tokens/scales";
import { BottomSheet } from "./BottomSheet";
import { Button } from "./Button";
import { Chevron } from "./Chevron";
import type { IconComponent } from "./icon";
import { PopoverPanel } from "./PopoverPanel";
import { SlotIcon } from "./SlotIcon";
import { Text } from "./Text";

type ChipSlotResolver = SlotResolver<"SearchableFilter">;

/** What is chosen, in as few words as fit: "Open", or "Open" and 2 more. */
export type ChoiceSummary = { text: string; more: number };

export const summarizeChoices = (
  options: readonly { label: string }[],
): ChoiceSummary | null => {
  const [first, ...others] = options;
  return first ? { text: first.label, more: others.length } : null;
};

/** The same for a screen reader, which has room for a few more names. */
export const describeChoices = (
  options: readonly { label: string }[],
): string => {
  const names = options.slice(0, 3).map(({ label }) => label);
  const more = options.length - names.length;
  return [...names, ...(more > 0 ? [`${more} more`] : [])].join(", ") || "any";
};

type FilterChipProps = {
  label: string;
  icon?: IconComponent;
  /** Null while nothing is chosen. */
  summary: ChoiceSummary | null;
  /** What is chosen, for screen readers. */
  description: string;
  isOpen: boolean;
  triggerProps: PressableProps;
  /** Shows the choice without the look of an active filter. */
  atDefault?: boolean;
  /** Shows the clear button. It never opens the list. */
  onClear?: () => void;
  disabled?: boolean;
  slot: ChipSlotResolver;
  style?: StyleProp<ViewStyle>;
  testID?: string;
  /** The list or calendar. A popover on wide screens, a sheet on phones. */
  children: ReactNode;
  onClose: () => void;
  /** Adds the owner's slot styles to the popover. */
  popoverSlot: (base: ViewStyle) => StyleProp<ViewStyle>;
  panelSize?: { minWidth?: number; maxHeight?: number };
  /** Set false when the content brings its own scrolling list. */
  scrollable?: boolean;
  /** Adds "Done" to the sheet. One choice closes it by itself. */
  hasDone?: boolean;
  /** Only the icon and how many are chosen, for a narrow toolbar. */
  compact?: boolean;
};

/**
 * A toolbar chip that says what it filters by and opens a panel to change it.
 * The clear button sits beside the pressable words, because a button cannot hold
 * another one.
 */
export const FilterChip = ({
  label,
  icon,
  summary,
  description,
  isOpen,
  triggerProps,
  atDefault = false,
  onClear,
  disabled = false,
  slot,
  style,
  testID,
  children,
  onClose,
  popoverSlot,
  panelSize,
  scrollable = true,
  hasDone = true,
  compact = false,
}: FilterChipProps) => {
  const { colors } = useTheme();
  const styles = useStyles();
  const { isWide, touch } = useResponsive();
  const anchor = useRef<ViewInstance>(null);
  const trigger = useRef<ViewInstance>(null);
  const { hovered, focusVisible, interactionProps } = useInteraction();
  const focusRing = useFocusRing(focusVisible);
  const transition = useCssTransition("background-color, border-color");
  const active = summary !== null && !atDefault;
  const { height, reach } = useChipSize();
  const iconOnly = compact && icon !== undefined;
  useWebTitle(trigger, iconOnly ? `${label}: ${description}` : undefined);
  const ink = disabled
    ? colors.textSubtle
    : active
      ? colors.accentText
      : colors.text;
  const quietInk = active && !disabled ? colors.accentText : colors.textSubtle;
  const words = { color: ink };
  const valueStyle = slot("value", [styles.value, words]);
  const clearable = onClear !== undefined && active && !disabled && !iconOnly;
  return (
    <>
      <View
        ref={anchor}
        style={slot(
          [
            "root",
            active && "rootActive",
            isOpen && "rootOpen",
            disabled && "rootDisabled",
          ],
          [
            styles.chip,
            transition,
            { minHeight: height },
            hovered && !disabled && styles.chipHovered,
            active && styles.chipActive,
            isOpen && styles.chipOpen,
            disabled && styles.chipDisabled,
            focusRing,
          ],
          style,
        )}
      >
        <Pressable
          {...interactionProps}
          {...triggerProps}
          ref={trigger}
          role="button"
          aria-label={`${label} filter: ${description}`}
          disabled={disabled}
          testID={testID}
          style={[
            styles.trigger,
            clearable && styles.triggerBesideClear,
            iconOnly && styles.triggerCompact,
            reach,
          ]}
        >
          {icon && (
            <SlotIcon
              icon={icon}
              size={iconOnly ? 16 : 14}
              color={iconOnly ? ink : quietInk}
              style={slot("icon", styles.icon)}
            />
          )}
          {iconOnly ? (
            summary &&
            !atDefault && (
              <Text variant="label" tabular style={valueStyle}>
                {summary.more + 1}
              </Text>
            )
          ) : (
            <>
              <Text
                variant="label"
                numberOfLines={1}
                style={slot("label", [styles.label, words])}
              >
                {summary ? `${label}: ` : label}
                {summary && (
                  <Text variant="label" style={valueStyle}>
                    {summary.text}
                  </Text>
                )}
              </Text>
              {summary !== null && summary.more > 0 && (
                <Text
                  variant="label"
                  tabular
                  style={[valueStyle, styles.more]}
                  testID={testID && `${testID}-more`}
                >
                  {`+${summary.more}`}
                </Text>
              )}
            </>
          )}
          {!clearable && !iconOnly && (
            <Chevron
              open={isOpen}
              size={14}
              color={quietInk}
              style={slot("chevron")}
            />
          )}
        </Pressable>
        {clearable && (
          <ClearButton
            label={`Clear ${label.toLowerCase()} filter`}
            width={touch ? 44 : 26}
            size={14}
            styleOf={(base) => slot("clearButton", base)}
            style={reach}
            onPress={() => {
              onClear?.();
              // This button goes away, so keep the keyboard's place.
              trigger.current?.focus();
            }}
            testID={testID && `${testID}-clear`}
          />
        )}
      </View>
      {isWide ? (
        <PopoverPanel
          visible={isOpen}
          onClose={onClose}
          name={`${label} filter`}
          anchor={anchor}
          size={panelSize}
          // A chip that grows can wrap onto the next line.
          measureKey={`${summary?.text} ${summary?.more} ${iconOnly}`}
          slot={popoverSlot}
          testID="filter-popover"
        >
          {children}
        </PopoverPanel>
      ) : (
        <BottomSheet
          visible={isOpen}
          onClose={onClose}
          title={label}
          scrollable={scrollable}
          footer={hasDone && <Button onPress={onClose}>Done</Button>}
        >
          {children}
        </BottomSheet>
      )}
    </>
  );
};

/** A slim chip, and how far a finger can press past its edges. */
const useChipSize = () => {
  const { density } = useTheme();
  const { touch } = useResponsive();
  const height = getChipHeight(touch, density);
  return {
    height,
    reach: touch
      ? {
          marginVertical: (height - getDensityScale(density).row.touch) / 2 - 1,
        }
      : undefined,
  };
};

/** A toolbar chip that is on or off. It opens nothing. */
export const ToggleChip = ({
  label,
  icon,
  isOn,
  onToggle,
  compact = false,
  slot,
  testID,
}: {
  label: string;
  icon?: IconComponent;
  isOn: boolean;
  onToggle: () => void;
  /** Only the icon, for a narrow toolbar. */
  compact?: boolean;
  slot: ChipSlotResolver;
  testID?: string;
}) => {
  const { colors } = useTheme();
  const styles = useStyles();
  const trigger = useRef<ViewInstance>(null);
  const { hovered, focusVisible, interactionProps } = useInteraction();
  const focusRing = useFocusRing(focusVisible);
  const transition = useCssTransition("background-color, border-color");
  const { height, reach } = useChipSize();
  useWebTitle(
    trigger,
    compact ? `${label}: ${isOn ? "on" : "off"}` : undefined,
  );
  const ink = isOn ? colors.accentText : colors.text;
  // A tick says it is on without relying on the color.
  const ownIcon = compact ? (icon ?? ListFilter) : icon;
  const icons = [ownIcon, isOn && Check].filter((shown) => shown !== undefined);
  return (
    <View
      style={slot(
        ["root", isOn && "rootActive"],
        [
          styles.chip,
          transition,
          { minHeight: height },
          hovered && styles.chipHovered,
          isOn && styles.chipActive,
          focusRing,
        ],
      )}
    >
      <Pressable
        {...interactionProps}
        {...webProps({ "aria-pressed": isOn })}
        ref={trigger}
        role="button"
        aria-label={label}
        // Phones have no "pressed" state, so they say "selected".
        aria-selected={isWeb ? undefined : isOn}
        onPress={onToggle}
        testID={testID}
        style={[styles.trigger, compact && styles.triggerCompact, reach]}
      >
        {icons.map(
          (shown, index) =>
            shown && (
              <SlotIcon
                key={index}
                icon={shown}
                size={compact ? 16 : 14}
                color={isOn || compact ? ink : colors.textSubtle}
                style={slot("icon", styles.icon)}
              />
            ),
        )}
        {!compact && (
          <Text
            variant="label"
            numberOfLines={1}
            style={slot("label", [
              styles.label,
              { color: ink },
              isOn && styles.value,
            ])}
          >
            {label}
          </Text>
        )}
      </Pressable>
    </View>
  );
};

/** An × as tall as the control it sits in. */
export const ClearButton = ({
  label,
  width,
  size = 16,
  styleOf = (base) => base,
  style,
  onPress,
  testID,
}: {
  label: string;
  width: number;
  size?: number;
  /** Adds the owner's slot styles. */
  styleOf?: (base: StyleProp<ViewStyle>) => StyleProp<ViewStyle>;
  /** Places the button. */
  style?: ViewStyle;
  onPress: () => void;
  testID?: string;
}) => {
  const { colors } = useTheme();
  const styles = useStyles();
  const { hovered, focusVisible, interactionProps } = useInteraction();
  const focusRing = useFocusRing(focusVisible, -2);
  const { frame, color } = splitIconStyle(
    styleOf([styles.clear, { width }, style, focusRing]),
    hovered ? colors.text : colors.textMuted,
  );
  return (
    <Pressable
      {...interactionProps}
      role="button"
      aria-label={label}
      onPress={onPress}
      testID={testID}
      style={frame}
    >
      <X size={size} color={color} strokeWidth={2} />
    </Pressable>
  );
};

const useStyles = createThemedStyles(
  ({ borders, colors, density, radii, spacing }) => {
    const { space } = getDensityScale(density);
    return {
      chip: {
        alignItems: "stretch",
        backgroundColor: colors.surface,
        borderColor: colors.borderStrong,
        borderRadius: radii.md,
        borderWidth: borders.width,
        flexDirection: "row",
        flexShrink: 1,
        maxWidth: 280,
        minWidth: 0,
      },
      chipHovered: { borderColor: colors.controlBorder },
      chipActive: {
        backgroundColor: colors.accentSoft,
        borderColor: colors.accentText,
      },
      chipOpen: { borderColor: colors.focusRing },
      chipDisabled: {
        backgroundColor: colors.surfaceSubtle,
        borderColor: colors.border,
      },
      trigger: {
        alignItems: "center",
        flexDirection: "row",
        flexShrink: 1,
        gap: spacing.xs + 2,
        minWidth: 0,
        ...noOutline,
        paddingHorizontal: Math.max(8, space(spacing.md)),
      },
      triggerCompact: {
        justifyContent: "center",
        minWidth: 34,
        paddingHorizontal: spacing.sm,
      },
      triggerBesideClear: { paddingRight: spacing.xxs },
      icon: { flexShrink: 0 },
      label: { flexShrink: 1 },
      value: { fontWeight: "600" },
      more: { flexShrink: 0 },
      clear: {
        alignItems: "center",
        alignSelf: "stretch",
        borderRadius: radii.sm,
        justifyContent: "center",
      },
    };
  },
);
