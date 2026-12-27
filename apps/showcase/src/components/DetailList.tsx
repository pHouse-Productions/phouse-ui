import { createThemedStyles, Text } from "@phouse/ui";
import { View } from "react-native";

export type Detail = { label: string; value: string; tabular?: boolean };

export const DetailList = ({ details }: { details: readonly Detail[] }) => {
  const styles = useStyles();
  return (
    <View>
      {details.map(({ label, value, tabular }) => (
        <View key={label} style={styles.row}>
          <Text variant="label" tone="muted" style={styles.label}>
            {label}
          </Text>
          <Text
            variant="label"
            tabular={tabular}
            align="right"
            style={styles.value}
          >
            {value}
          </Text>
        </View>
      ))}
    </View>
  );
};

const useStyles = createThemedStyles(({ borders, colors, spacing }) => ({
  row: {
    borderBottomColor: colors.border,
    borderBottomWidth: borders.width,
    flexDirection: "row",
    gap: spacing.lg,
    justifyContent: "space-between",
    paddingVertical: 10,
  },
  label: { fontWeight: "400" },
  value: { flex: 1 },
}));
