import { View } from "react-native";
import { useSlots, type SlotProps } from "../theme/slots";
import { createThemedStyles, useTheme } from "../theme/ThemeProvider";
import { textSize } from "../tokens/scales";
import { getToneColors, type StatusTone } from "../tokens/theme";
import { Text } from "./Text";

export type ActivityItem = {
  id: string;
  title: string;
  description?: string;
  /** Already formatted, such as "Mar 12, 9:40 AM". */
  time: string;
  /** Colors the dot. The title must still say what happened. */
  tone?: StatusTone;
};

export type ActivityTimelineProps = SlotProps<"ActivityTimeline"> & {
  items: readonly ActivityItem[];
  "aria-label"?: string;
};

/** What happened to a record, newest first. */
export const ActivityTimeline = ({
  items,
  "aria-label": ariaLabel = "Activity",
  styles: slotStyles,
  style,
}: ActivityTimelineProps) => {
  const { colors } = useTheme();
  const styles = useStyles();
  const slot = useSlots("ActivityTimeline", slotStyles);
  return (
    <View
      role="list"
      aria-label={ariaLabel}
      style={slot("root", styles.list, style)}
    >
      {items.map(
        ({ id, title, description, time, tone = "neutral" }, index) => (
          <View key={id} role="listitem" style={slot("item", styles.item)}>
            <View style={styles.rail}>
              <View
                style={slot("marker", [
                  styles.marker,
                  { backgroundColor: getToneColors(colors, tone).solid },
                ])}
              />
              {index < items.length - 1 && (
                <View style={slot("line", styles.line)} />
              )}
            </View>
            <View style={styles.text}>
              <Text style={slot("title", styles.title)}>{title}</Text>
              {description && (
                <Text
                  variant="label"
                  tone="muted"
                  style={slot("description", styles.description)}
                >
                  {description}
                </Text>
              )}
              <Text
                variant="caption"
                tone="subtle"
                tabular
                style={slot("time")}
              >
                {time}
              </Text>
            </View>
          </View>
        ),
      )}
    </View>
  );
};

const useStyles = createThemedStyles(
  ({ borders, colors, radii, spacing, typography }) => ({
    list: { alignSelf: "stretch" },
    item: { flexDirection: "row", gap: spacing.md },
    rail: { alignItems: "center", width: 10 },
    marker: { borderRadius: radii.full, height: 10, marginTop: 5, width: 10 },
    line: {
      backgroundColor: colors.border,
      flex: 1,
      marginTop: spacing.xs,
      width: borders.width,
    },
    text: { flex: 1, gap: spacing.xxs, paddingBottom: spacing.lg },
    title: { fontWeight: "500", ...textSize(typography.control) },
    description: { fontWeight: "400" },
  }),
);
