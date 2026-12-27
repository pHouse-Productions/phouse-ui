import {
  Card,
  createThemedStyles,
  Text,
  useResponsive,
  type TextTone,
} from "@phouse/ui";
import { View } from "react-native";

export type Metric = {
  label: string;
  value: string;
  detail?: string;
  tone?: TextTone;
};

/** Four figures on one surface, split by hairlines instead of four cards. */
export const MetricStrip = ({ metrics }: { metrics: readonly Metric[] }) => {
  const styles = useStyles();
  const { isWide } = useResponsive();
  return (
    <Card padding="none" style={styles.strip}>
      {metrics.map((metric, index) => (
        <View
          key={metric.label}
          style={[
            isWide ? styles.metricWide : styles.metricNarrow,
            (isWide ? index > 0 : index % 2 === 1) && styles.dividerLeft,
            !isWide && index > 1 && styles.dividerTop,
          ]}
        >
          <Text variant="label" tone="muted" style={styles.label}>
            {metric.label}
          </Text>
          <Text
            variant="title"
            tone={metric.tone}
            tabular
            numberOfLines={1}
            style={isWide && styles.valueWide}
          >
            {metric.value}
          </Text>
          {metric.detail && (
            <Text variant="caption" tone="subtle" tabular>
              {metric.detail}
            </Text>
          )}
        </View>
      ))}
    </Card>
  );
};

const useStyles = createThemedStyles(
  ({ borders, colors, spacing, typography }) => ({
    strip: { flexDirection: "row", flexWrap: "wrap" },
    metricWide: {
      flex: 1,
      gap: spacing.xxs,
      paddingHorizontal: 20,
      paddingVertical: spacing.lg,
    },
    metricNarrow: {
      gap: spacing.xxs,
      paddingHorizontal: spacing.lg,
      paddingVertical: 14,
      width: "50%",
    },
    dividerLeft: {
      borderLeftColor: colors.border,
      borderLeftWidth: borders.width,
    },
    dividerTop: {
      borderTopColor: colors.border,
      borderTopWidth: borders.width,
    },
    label: { fontWeight: "400" },
    // Half a phone is too narrow for more than title size.
    valueWide: {
      fontSize: Math.round(typography.title.fontSize * 1.2),
      letterSpacing: typography.title.letterSpacing * 1.2,
      lineHeight: Math.round(typography.title.lineHeight * 1.15),
    },
  }),
);
