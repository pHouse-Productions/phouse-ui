import CircleAlert from "lucide-react-native/icons/circle-alert";
import Plus from "lucide-react-native/icons/plus";
import {
  ActivityIndicator,
  Pressable,
  View,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from "react-native";
import type { ComboboxState } from "../hooks/useCombobox";
import { useResponsive } from "../platform/useResponsive";
import { isWeb } from "../platform/web";
import { splitIconStyle } from "../theme/slots";
import { createThemedStyles, useTheme } from "../theme/ThemeProvider";
import { getDensityScale } from "../tokens/density";
import { textSize } from "../tokens/scales";
import { Button } from "./Button";
import { Text } from "./Text";

/** What the search is doing: loading, or a problem with a way to try again. */
export const SearchStatus = ({
  combobox: { isSearching, error, createError, retry },
  frameStyle,
  textStyle,
}: {
  combobox: ComboboxState;
  /** Adds the owner's slot styles to the line and to its words. */
  frameStyle: (base: StyleProp<ViewStyle>) => StyleProp<ViewStyle>;
  textStyle: (base: StyleProp<TextStyle>) => StyleProp<TextStyle>;
}) => {
  const { colors } = useTheme();
  const styles = useStyles();
  const problem = createError ?? (isSearching ? null : error);
  if (!problem && !isSearching) return null;
  return (
    <View
      role={problem ? "alert" : "status"}
      style={frameStyle([styles.status, problem !== null && styles.problem])}
      testID="combobox-status"
    >
      {problem ? (
        <CircleAlert size={14} color={colors.dangerText} strokeWidth={2} />
      ) : (
        <ActivityIndicator size={14} color={colors.textSubtle} />
      )}
      <Text
        variant="label"
        tone={problem ? "danger" : "subtle"}
        style={textStyle(styles.statusText)}
      >
        {problem ?? "Searching"}
      </Text>
      {problem && !createError && (
        <Button size="sm" variant="ghost" onPress={() => retry()}>
          Try again
        </Button>
      )}
    </View>
  );
};

export const CreateRow = ({
  combobox,
  label,
  frameStyle,
  labelStyle,
}: {
  combobox: ComboboxState;
  label: string;
  /** Adds the owner's slot styles to the row and to its words. */
  frameStyle: (
    active: boolean,
    base: StyleProp<ViewStyle>,
  ) => StyleProp<ViewStyle>;
  labelStyle: (base: StyleProp<TextStyle>) => StyleProp<TextStyle>;
}) => {
  const { colors, density } = useTheme();
  const styles = useStyles();
  const { touch } = useResponsive();
  const { row } = getDensityScale(density);
  const active = isWeb && combobox.highlightedIndex === combobox.options.length;
  const wordStyle = labelStyle([
    styles.createLabel,
    { color: colors.accentText },
  ]);
  const ink = splitIconStyle(wordStyle, colors.accentText).color;
  return (
    <Pressable
      {...combobox.getCreateProps()}
      aria-label={label}
      testID="combobox-create"
      style={frameStyle(active, [
        styles.createRow,
        { minHeight: touch ? row.touch + 8 : row.pointer },
        active && styles.createActive,
      ])}
    >
      {combobox.isCreating ? (
        <ActivityIndicator size={16} color={ink} />
      ) : (
        <Plus size={16} color={ink} strokeWidth={2} />
      )}
      <Text style={wordStyle}>{label}</Text>
    </Pressable>
  );
};

const useStyles = createThemedStyles(
  ({ borders, colors, radii, spacing, typography }) => ({
    status: {
      alignItems: "center",
      flexDirection: "row",
      gap: spacing.sm,
      minHeight: 32,
      paddingHorizontal: spacing.md,
    },
    problem: { backgroundColor: colors.dangerSoft },
    statusText: { flex: 1, fontWeight: "400" },
    createRow: {
      alignItems: "center",
      borderRadius: radii.md,
      borderTopColor: colors.border,
      borderTopWidth: borders.width,
      flexDirection: "row",
      gap: spacing.sm,
      paddingHorizontal: spacing.sm,
      paddingVertical: 6,
    },
    createActive: { backgroundColor: colors.surfaceHover },
    createLabel: {
      flex: 1,
      ...textSize(typography.control),
      fontWeight: "600",
    },
  }),
);
