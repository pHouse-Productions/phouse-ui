import { createContext, useContext, type ReactNode } from "react";
import { View, type StyleProp, type ViewStyle } from "react-native";
import { useSlots, type SlotProps } from "../theme/slots";
import { createThemedStyles, useTheme } from "../theme/ThemeProvider";
import type { ComponentStyles } from "../tokens/componentSlots";
import { getDensityScale } from "../tokens/density";
import { Heading, Text } from "./Text";

export type CardPadding = "none" | "sm" | "md" | "lg";
const paddingSteps = { sm: "md", md: "lg", lg: "xl" } as const;

/** What a card shares with the header, content and footer inside it. */
const CardContext = createContext<{
  padding: CardPadding;
  styles?: ComponentStyles<"Card">;
}>({ padding: "md" });

const useCard = () => {
  const { density, spacing } = useTheme();
  const { padding, styles } = useContext(CardContext);
  const { space } = getDensityScale(density);
  return {
    padding: padding === "none" ? 0 : space(spacing[paddingSteps[padding]]),
    slot: useSlots("Card", styles),
  };
};

export type CardProps = SlotProps<"Card"> & {
  children: ReactNode;
  /** `flat` drops the surface and border, for grouping on an open page. */
  variant?: "default" | "subtle" | "flat";
  padding?: CardPadding;
};

export const Card = ({
  children,
  variant = "default",
  padding = "md",
  styles: slotStyles,
  style,
}: CardProps) => {
  const styles = useStyles();
  const slot = useSlots("Card", slotStyles);
  return (
    <CardContext.Provider value={{ padding, styles: slotStyles }}>
      <View
        style={slot(["root", variant], [styles.card, styles[variant]], style)}
      >
        {children}
      </View>
    </CardContext.Provider>
  );
};

export type CardHeaderProps = {
  title: string;
  subtitle?: string;
  /** Right-aligned slot for one or two compact actions. */
  action?: ReactNode;
  style?: StyleProp<ViewStyle>;
};

export const CardHeader = ({
  title,
  subtitle,
  action,
  style,
}: CardHeaderProps) => {
  const styles = useStyles();
  const { padding, slot } = useCard();
  return (
    <View
      style={slot(
        "header",
        [styles.header, { paddingHorizontal: padding, paddingTop: padding }],
        style,
      )}
    >
      <View style={styles.headerText}>
        <Heading level={3} style={slot("title")}>
          {title}
        </Heading>
        {subtitle && (
          <Text
            variant="label"
            tone="muted"
            style={slot("subtitle", styles.subtitle)}
          >
            {subtitle}
          </Text>
        )}
      </View>
      {action}
    </View>
  );
};

type CardSectionProps = { children: ReactNode; style?: StyleProp<ViewStyle> };

export const CardContent = ({ children, style }: CardSectionProps) => {
  const { padding, slot } = useCard();
  return <View style={slot("content", { padding }, style)}>{children}</View>;
};

export const CardFooter = ({ children, style }: CardSectionProps) => {
  const styles = useStyles();
  const { padding, slot } = useCard();
  return (
    <View
      style={slot(
        "footer",
        [styles.footer, { paddingHorizontal: padding }],
        style,
      )}
    >
      {children}
    </View>
  );
};

const useStyles = createThemedStyles(
  ({ borders, colors, density, radii, spacing }) => ({
    card: { borderRadius: radii.lg, borderWidth: borders.width },
    default: { backgroundColor: colors.surface, borderColor: colors.border },
    subtle: {
      backgroundColor: colors.surfaceSubtle,
      borderColor: colors.surfaceSubtle,
    },
    flat: {
      backgroundColor: "transparent",
      borderColor: "transparent",
      borderWidth: 0,
    },
    header: { alignItems: "center", flexDirection: "row", gap: spacing.md },
    headerText: { flex: 1, gap: spacing.xxs },
    subtitle: { fontWeight: "400" },
    footer: {
      paddingVertical: getDensityScale(density).space(spacing.md),
      alignItems: "center",
      borderTopColor: colors.border,
      borderTopWidth: borders.width,
      flexDirection: "row",
      gap: spacing.sm,
      justifyContent: "flex-end",
    },
  }),
);
