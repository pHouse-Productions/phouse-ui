import ChevronRight from "lucide-react-native/icons/chevron-right";
import { useContext, type ReactNode } from "react";
import { Pressable, View } from "react-native";
import { useFocusRing, useInteraction } from "../platform/useInteraction";
import { useResponsive } from "../platform/useResponsive";
import { useSlots, type SlotProps } from "../theme/slots";
import { createThemedStyles, useTheme } from "../theme/ThemeProvider";
import { getDensityScale } from "../tokens/density";
import { textSize } from "../tokens/scales";
import type { IconComponent } from "./icon";
import { Collapsible } from "./Collapsible";
import { SettingsInsetContext } from "./SettingsGroup";
import { SlotIcon } from "./SlotIcon";
import { Text } from "./Text";

export type SettingsRowProps = SlotProps<"SettingsRow"> & {
  label: string;
  description?: string;
  icon?: IconComponent;
  /** The current choice, such as "English" or "3 devices". */
  value?: string;
  /**
   * A control at the end, such as `<Switch hideLabel label="Alerts" … />`. A row
   * with `onPress` shows a chevron without one.
   */
  accessory?: ReactNode;
  onPress?: () => void;
  destructive?: boolean;
  /** Shown right under the row, for a change that was not saved. */
  error?: string;
  disabled?: boolean;
  /** More under the row, such as a few badges. */
  children?: ReactNode;
  testID?: string;
};

/** One setting: what it is, what it is set to, and how to change it. */
export const SettingsRow = ({
  label,
  description,
  icon,
  value,
  accessory,
  onPress,
  destructive = false,
  error,
  disabled = false,
  children,
  testID,
  styles: slotStyles,
  style,
}: SettingsRowProps) => {
  const { colors, density } = useTheme();
  const styles = useStyles();
  const slot = useSlots("SettingsRow", slotStyles);
  const { touch } = useResponsive();
  const inset = useContext(SettingsInsetContext) ?? 0;
  const { hovered, pressed, focusVisible, interactionProps } = useInteraction();
  const focusRing = useFocusRing(focusVisible, -2);
  const { row } = getDensityScale(density);
  const quietInk = disabled ? colors.textSubtle : colors.textMuted;

  const content = (
    <>
      {icon && (
        <SlotIcon
          icon={icon}
          size={18}
          color={destructive && !disabled ? colors.dangerText : quietInk}
          style={slot("icon")}
        />
      )}
      <View style={styles.words}>
        <Text
          tone={disabled ? "subtle" : destructive ? "danger" : "default"}
          style={slot(
            ["label", destructive && "labelDestructive"],
            styles.label,
          )}
        >
          {label}
        </Text>
        {description && (
          <Text
            variant="label"
            tone={disabled ? "subtle" : "muted"}
            style={slot("description", styles.description)}
          >
            {description}
          </Text>
        )}
      </View>
      {value !== undefined && (
        <Text
          tone={disabled ? "subtle" : "muted"}
          tabular
          style={slot("value", styles.value)}
        >
          {value}
        </Text>
      )}
      {onPress && accessory === undefined && !destructive && (
        <ChevronRight size={16} color={colors.textSubtle} strokeWidth={2} />
      )}
    </>
  );
  const box = [
    styles.row,
    { minHeight: (touch ? row.touch : row.pointer) + 8, paddingLeft: inset },
    !accessory && { paddingRight: inset },
  ];
  return (
    <View
      style={slot(
        [
          "root",
          hovered && !disabled && "rowHovered",
          pressed && !disabled && "rowPressed",
        ],
        [
          onPress && hovered && !disabled && styles.hovered,
          onPress && pressed && !disabled && styles.pressed,
        ],
        style,
      )}
    >
      <View style={styles.line}>
        {onPress ? (
          <Pressable
            {...interactionProps}
            role="button"
            aria-label={value === undefined ? label : `${label}, ${value}`}
            accessibilityHint={description}
            disabled={disabled}
            onPress={onPress}
            testID={testID}
            style={slot("row", [...box, focusRing])}
          >
            {content}
          </Pressable>
        ) : (
          <View testID={testID} style={slot("row", box)}>
            {content}
          </View>
        )}
        {/* Beside the pressable, because a button cannot hold another one. */}
        {accessory && (
          <View style={[styles.accessory, { paddingRight: inset }]}>
            {accessory}
          </View>
        )}
      </View>
      {children && (
        <View style={[styles.more, { paddingHorizontal: inset }]}>
          {children}
        </View>
      )}
      <Collapsible open={Boolean(error)} gap={0} unmountOnCollapse>
        {error && (
          <Text
            variant="label"
            tone="danger"
            role="alert"
            style={slot("error", [styles.error, { paddingHorizontal: inset }])}
          >
            {error}
          </Text>
        )}
      </Collapsible>
    </View>
  );
};

const useStyles = createThemedStyles(
  ({ colors, density, spacing, typography }) => {
    const { space } = getDensityScale(density);
    return {
      line: { alignItems: "center", flexDirection: "row" },
      row: {
        alignItems: "center",
        flex: 1,
        flexDirection: "row",
        gap: spacing.md,
        minWidth: 0,
        paddingVertical: space(spacing.md),
      },
      hovered: { backgroundColor: colors.surfaceHover },
      pressed: { backgroundColor: colors.surfacePressed },
      words: { flex: 1, gap: spacing.xxs, minWidth: 0 },
      label: textSize(typography.control),
      description: { fontWeight: "400" },
      value: {
        flexShrink: 1,
        textAlign: "right",
        ...textSize(typography.control),
      },
      accessory: { flexShrink: 0, paddingLeft: spacing.md },
      more: { paddingBottom: space(spacing.md) },
      error: { fontWeight: "400", paddingBottom: space(spacing.md) },
    };
  },
);
