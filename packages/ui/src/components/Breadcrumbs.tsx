import ChevronRight from "lucide-react-native/icons/chevron-right";
import { Fragment } from "react";
import { Pressable, View, type GestureResponderEvent } from "react-native";
import { useFocusRing, useInteraction } from "../platform/useInteraction";
import { useResponsive } from "../platform/useResponsive";
import { isWeb, webProps } from "../platform/web";
import type { SlotResolver } from "../theme/slots";
import { createThemedStyles, useTheme } from "../theme/ThemeProvider";
import { opensElsewhere } from "./sideMenuModel";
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

type Slot = SlotResolver<"ScreenHeader">;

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
  const isLink = isWeb && Boolean(href);
  const canPress = isLink || onPress !== undefined;
  const text = (
    <Text
      variant="caption"
      tone={!canPress || hovered ? "default" : "muted"}
      numberOfLines={1}
      style={slot(["breadcrumb", !canPress && isLast && "breadcrumbCurrent"])}
    >
      {label}
    </Text>
  );
  if (!canPress)
    return (
      <View
        {...webProps({ "aria-current": isLast ? "page" : undefined })}
        style={styles.crumb}
      >
        {text}
      </View>
    );
  const press = (event: GestureResponderEvent) => {
    if (isLink) {
      if (!onPress || opensElsewhere(event as object)) return;
      event.preventDefault();
    }
    onPress?.();
  };
  return (
    <Pressable
      {...interactionProps}
      {...(isLink ? { href } : {})}
      role={isLink ? "link" : "button"}
      aria-label={label}
      onPress={press}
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
