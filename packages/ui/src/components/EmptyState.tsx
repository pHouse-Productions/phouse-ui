import type { ReactNode } from "react";
import { View } from "react-native";
import { useSlots, type SlotProps } from "../theme/slots";
import { createThemedStyles, useTheme } from "../theme/ThemeProvider";
import { getDensityScale } from "../tokens/density";
import type { IconComponent } from "./icon";
import { SlotIcon } from "./SlotIcon";
import { Heading, Text } from "./Text";

export type EmptyStateProps = SlotProps<"EmptyState"> & {
  title: string;
  description?: string;
  icon?: IconComponent;
  action?: ReactNode;
};

export const EmptyState = ({
  title,
  description,
  icon,
  action,
  styles: slotStyles,
  style,
}: EmptyStateProps) => {
  const { colors } = useTheme();
  const styles = useStyles();
  const slot = useSlots("EmptyState", slotStyles);
  return (
    <View style={slot("root", styles.root, style)}>
      {icon && (
        <SlotIcon
          icon={icon}
          size={24}
          color={colors.textSubtle}
          strokeWidth={1.5}
          style={slot("icon")}
        />
      )}
      <View style={styles.text}>
        <Heading level={3} align="center" style={slot("title")}>
          {title}
        </Heading>
        {description && (
          <Text tone="muted" align="center" style={slot("description")}>
            {description}
          </Text>
        )}
      </View>
      {action}
    </View>
  );
};

const useStyles = createThemedStyles(({ density, spacing }) => ({
  root: {
    alignItems: "center",
    gap: spacing.lg,
    paddingHorizontal: spacing.xl,
    paddingVertical: getDensityScale(density).space(spacing.xxxl),
  },
  text: { alignItems: "center", gap: spacing.xs, maxWidth: 380 },
}));
