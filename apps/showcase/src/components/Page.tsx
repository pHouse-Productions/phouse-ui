import {
  createThemedStyles,
  Heading,
  KeyboardSafeView,
  Text,
  useBreakpoint,
  useResponsive,
  useTheme,
} from "@phouse/ui";
import type { ReactNode } from "react";
import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export const Page = ({
  title,
  description,
  action,
  children,
}: {
  title: string;
  description: string;
  action?: ReactNode;
  children: ReactNode;
}) => {
  const styles = useStyles();
  const { isWide } = useResponsive();
  const insets = useSafeAreaInsets();
  const { spacing, theme } = useTheme();
  const about = (
    <Text
      variant={isWide ? "body" : "label"}
      tone="muted"
      numberOfLines={isWide ? undefined : 2}
      style={styles.description}
    >
      {description}
    </Text>
  );
  return (
    <KeyboardSafeView
      // The padding below lets content scroll under the Home Indicator.
      safeArea={false}
      styles={{
        content: [
          styles.content,
          isWide ? styles.wide : styles.narrow,
          { paddingBottom: insets.bottom + (isWide ? 64 : spacing.xxxl) },
        ],
      }}
    >
      <View style={isWide ? styles.headerWide : styles.headerNarrow}>
        <View style={styles.headerText}>
          <Heading
            level={1}
            variant={isWide ? "display" : "title"}
            style={{ textTransform: theme.typography.display.textTransform }}
          >
            {title}
          </Heading>
          {isWide && about}
        </View>
        {action}
      </View>
      {!isWide && <View style={styles.aboutNarrow}>{about}</View>}
      {children}
    </KeyboardSafeView>
  );
};

/**
 * One topic on a gallery page. Wide screens put the explanation beside the
 * examples; `stacked` keeps it above for content that needs the full width.
 */
export const Section = ({
  title,
  description,
  stacked = false,
  children,
}: {
  title: string;
  description?: string;
  stacked?: boolean;
  children: ReactNode;
}) => {
  const styles = useStyles();
  const { breakpoint } = useBreakpoint();
  const beside = !stacked && breakpoint === "xl";
  return (
    <View style={[styles.section, beside && styles.sectionBeside]}>
      <View style={[styles.sectionText, beside && styles.sectionTextBeside]}>
        <Heading level={2} variant="section">
          {title}
        </Heading>
        {description && (
          <Text variant="label" tone="muted" style={styles.sectionDescription}>
            {description}
          </Text>
        )}
      </View>
      <View style={beside ? styles.sectionContentBeside : undefined}>
        {children}
      </View>
    </View>
  );
};

/** Wrapping row for related controls. */
export const Cluster = ({ children }: { children: ReactNode }) => (
  <View style={useStyles().cluster}>{children}</View>
);

const useStyles = createThemedStyles(({ borders, colors, spacing }) => ({
  content: { alignSelf: "center", maxWidth: 1200, width: "100%" },
  wide: { gap: spacing.xl, paddingHorizontal: spacing.xxl, paddingTop: 28 },
  narrow: {
    gap: spacing.lg,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
  },
  headerWide: { alignItems: "flex-end", flexDirection: "row", gap: spacing.xl },
  // The action stays on the title's line, so the page's content starts higher.
  headerNarrow: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.md,
  },
  aboutNarrow: { marginTop: -spacing.md },
  headerText: { flex: 1, gap: spacing.xs },
  description: { fontWeight: "400", maxWidth: 620 },
  section: {
    borderTopColor: colors.border,
    borderTopWidth: borders.width,
    gap: spacing.lg,
    paddingTop: spacing.xl,
  },
  sectionBeside: { flexDirection: "row", gap: spacing.xxxl },
  sectionText: { gap: spacing.xs },
  sectionTextBeside: { width: 240 },
  sectionDescription: { fontWeight: "400", maxWidth: 560 },
  cluster: {
    alignItems: "center",
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.md,
  },
  sectionContentBeside: { flex: 1, minWidth: 0 },
}));
