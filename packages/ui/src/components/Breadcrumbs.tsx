import ChevronRight from "lucide-react-native/icons/chevron-right";
import { Fragment } from "react";
import { Pressable, View, type StyleProp } from "react-native";
import { useFocusRing, useInteraction } from "../platform/useInteraction";
import { useResponsive } from "../platform/useResponsive";
import { webProps } from "../platform/web";
import { createThemedStyles, useTheme } from "../theme/ThemeProvider";
import type { ComponentSlots } from "../tokens/componentSlots";
import { getLinkProps } from "./linkProps";
import { Text } from "./Text";

export type Breadcrumb = {
  label: string;
  onPress?: () => void;
  /**
   * Makes it a real link on the web. A plain click still runs `onPress` when there is
   * one. Phones need `onPress`.
   */
  href?: string;
};

type CrumbSlot = "breadcrumbs" | "breadcrumb" | "breadcrumbCurrent";
/** Any header with these slots fits: a screen's or a record's. */
type Slot = <Name extends CrumbSlot>(
  slot: Name | readonly (Name | false)[],
  base?: StyleProp<ComponentSlots["ScreenHeader"][Name]>,
) => StyleProp<ComponentSlots["ScreenHeader"][Name]>;

/** Where a screen sits, from the top. */
export const Breadcrumbs = ({
  items,
  slot,
}: {
  items: readonly Breadcrumb[];
  slot: Slot;
}) => {
  const styles = useStyles();
  const { colors } = useTheme();
  const { touch } = useResponsive();
  return (
    <View
      role="navigation"
      aria-label="Breadcrumb"
      style={slot("breadcrumbs", [styles.root, touch && styles.rootTouch])}
      testID="header-breadcrumbs"
    >
      {items.map((item, index) => (
        <Fragment key={`${index}-${item.label}`}>
          {index > 0 && (
            <View aria-hidden style={styles.separator}>
              <ChevronRight
                size={12}
                color={colors.textSubtle}
                strokeWidth={2}
              />
            </View>
          )}
          <Crumb item={item} isLast={index === items.length - 1} slot={slot} />
        </Fragment>
      ))}
    </View>
  );
};

const Crumb = ({
  item: { label, onPress, href },
  isLast,
  slot,
}: {
  item: Breadcrumb;
  isLast: boolean;
  slot: Slot;
}) => {
  const styles = useStyles();
  const { touch } = useResponsive();
  const { hovered, focusVisible, interactionProps } = useInteraction();
  const focusRing = useFocusRing(focusVisible, 0);
  const link = getLinkProps({ href, onPress });
  const text = (
    <Text
      variant="caption"
      tone={!link || hovered ? "default" : "muted"}
      numberOfLines={1}
      style={slot(["breadcrumb", !link && isLast && "breadcrumbCurrent"])}
    >
      {label}
    </Text>
  );
  if (!link)
    return (
      <View
        {...webProps({ "aria-current": isLast ? "page" : undefined })}
        style={styles.crumb}
      >
        {text}
      </View>
    );
  return (
    <Pressable
      {...interactionProps}
      {...link}
      aria-label={label}
      style={[styles.crumb, touch && styles.crumbTouch, focusRing]}
    >
      {text}
    </Pressable>
  );
};

const useStyles = createThemedStyles(({ radii, spacing }) => ({
  root: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.xs,
    minWidth: 0,
  },
  // Press areas reach into the space around the line, so the line stays slim.
  rootTouch: { marginVertical: -12 },
  separator: { flexShrink: 0 },
  crumb: {
    borderRadius: radii.sm,
    flexShrink: 1,
    justifyContent: "center",
    minHeight: 24,
    minWidth: 0,
  },
  crumbTouch: { minHeight: 44, minWidth: 24 },
}));
