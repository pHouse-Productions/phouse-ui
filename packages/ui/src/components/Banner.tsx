import CircleAlert from "lucide-react-native/icons/circle-alert";
import CircleCheck from "lucide-react-native/icons/circle-check";
import Info from "lucide-react-native/icons/info";
import TriangleAlert from "lucide-react-native/icons/triangle-alert";
import X from "lucide-react-native/icons/x";
import type { ReactNode } from "react";
import { View } from "react-native";
import { useResponsive } from "../platform/useResponsive";
import { useSlots, type SlotProps } from "../theme/slots";
import { createThemedStyles, useTheme } from "../theme/ThemeProvider";
import { textSize } from "../tokens/scales";
import { getDensityScale } from "../tokens/density";
import { getToneColors, type StatusTone } from "../tokens/theme";
import type { IconComponent } from "./icon";
import { IconButton } from "./IconButton";
import { SlotIcon } from "./SlotIcon";
import { Text } from "./Text";

export type FeedbackTone = "info" | "success" | "warning" | "danger";

export const feedbackTones: Record<
  FeedbackTone,
  { icon: IconComponent; status: StatusTone }
> = {
  info: { icon: Info, status: "accent" },
  success: { icon: CircleCheck, status: "success" },
  warning: { icon: TriangleAlert, status: "warning" },
  danger: { icon: CircleAlert, status: "danger" },
};

export type BannerProps = SlotProps<"Banner"> & {
  title: string;
  children?: string;
  tone?: FeedbackTone;
  action?: ReactNode;
  onDismiss?: () => void;
};

/** Inline callout that stays next to the content it explains. */
export const Banner = ({
  title,
  children,
  tone = "info",
  action,
  onDismiss,
  styles: slotStyles,
  style,
}: BannerProps) => {
  const { colors, spacing } = useTheme();
  const styles = useStyles();
  const slot = useSlots("Banner", slotStyles);
  const { touch } = useResponsive();
  const { icon, status } = feedbackTones[tone];
  const palette = getToneColors(colors, status);
  return (
    <View
      role={tone === "danger" ? "alert" : "status"}
      style={slot(
        "root",
        [styles.banner, { backgroundColor: palette.soft }],
        style,
      )}
    >
      <SlotIcon
        icon={icon}
        size={18}
        color={palette.text}
        style={slot("icon", styles.icon)}
      />
      <View style={slot("content", styles.content)}>
        <Text style={slot("title", styles.title)}>{title}</Text>
        {children && (
          <Text tone="muted" style={slot("body", styles.body)}>
            {children}
          </Text>
        )}
        {action && <View style={slot("action", styles.action)}>{action}</View>}
      </View>
      {onDismiss && (
        <View style={{ margin: touch ? -spacing.md : -6 }}>
          <IconButton
            icon={X}
            size="sm"
            aria-label={`Dismiss ${title}`}
            onPress={() => onDismiss()}
          />
        </View>
      )}
    </View>
  );
};

const useStyles = createThemedStyles(
  ({ density, radii, spacing, typography }) => ({
    banner: {
      alignSelf: "stretch",
      borderRadius: radii.md,
      flexDirection: "row",
      gap: spacing.md,
      padding: getDensityScale(density).space(spacing.md),
    },
    icon: { paddingTop: 1 },
    content: { flex: 1, gap: spacing.xxs },
    title: { fontWeight: "600", ...textSize(typography.control) },
    body: textSize(typography.control),
    action: { marginTop: spacing.sm },
  }),
);
