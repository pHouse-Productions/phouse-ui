import Sparkles from "lucide-react-native/icons/sparkles";
import { useEffect, useEffectEvent, useRef } from "react";
import {
  Pressable,
  type StyleProp,
  type TextInstance,
  type TextStyle,
  type ViewStyle,
} from "react-native";
import { useFocusRing, useInteraction } from "../platform/useInteraction";
import { useResponsive } from "../platform/useResponsive";
import { toElement } from "../platform/web";
import { createThemedStyles } from "../theme/ThemeProvider";
import type { ControlSize } from "../tokens/scales";
import type { HeaderAction } from "./actionModel";
import { Button } from "./Button";
import { IconButton } from "./IconButton";
import { getLinkProps, type LinkTarget } from "./linkProps";
import { Heading, Text, type HeadingProps } from "./Text";

export type AiHeaderAction = Omit<HeaderAction, "priority" | "destructive">;

/** Opens the assistant. Compact headers show only the icon. */
export const AiActionButton = ({
  action: { label, icon = Sparkles, variant = "secondary", ...action },
  compact,
  size = "md",
  defaultTestID = "header-ai",
  style,
}: {
  action: AiHeaderAction;
  compact: boolean;
  size?: ControlSize;
  defaultTestID?: string;
  style?: StyleProp<ViewStyle>;
}) => {
  const shared = {
    variant,
    size,
    onPress: () => action.onPress(),
    loading: action.loading,
    disabled: action.disabled,
    testID: action.testID ?? defaultTestID,
    style,
  };
  return compact ? (
    <IconButton {...shared} icon={icon} aria-label={label} title={label} />
  ) : (
    <Button {...shared} leftIcon={icon}>
      {label}
    </Button>
  );
};

/** Truncates when `lines` is set and shows the full title on hover when clipped. */
export const HeaderTitle = ({
  level,
  lines,
  style,
  testID,
  children,
}: {
  level: 1 | 2;
  lines?: number;
  style?: HeadingProps["style"];
  testID: string;
  children: string;
}) => {
  const ref = useRef<TextInstance>(null);
  const updateTooltip = useEffectEvent(() => {
    const element = toElement(ref.current);
    if (!element) return;
    if (lines === undefined) {
      element.removeAttribute("title");
      return;
    }
    const isCut =
      element.scrollWidth > element.clientWidth ||
      // Large type can stick out of its own line a little.
      (lines > 1 && element.scrollHeight > element.clientHeight + 4);
    if (isCut) element.title = children;
    else element.removeAttribute("title");
  });
  useEffect(() => updateTooltip(), [children, lines]);
  return (
    <Heading
      ref={ref}
      level={level}
      variant="title"
      numberOfLines={lines}
      ellipsizeMode={lines !== undefined ? "tail" : undefined}
      accessibilityLabel={children || undefined}
      aria-label={children || undefined}
      onLayout={() => updateTooltip()}
      style={[titleBase, lines !== undefined && titleClamped, style]}
      testID={testID}
    >
      {children}
    </Heading>
  );
};

const titleBase = { flexShrink: 1 } as const;
const titleClamped = { minWidth: 0 } as const;

/** Plain words, or a link to what they name, such as the record's client. */
export const HeaderSubtitle = ({
  children,
  lines,
  slot,
  base,
  testID,
  ...target
}: LinkTarget & {
  children: string;
  lines?: number;
  slot: (
    slot: readonly ("subtitle" | "subtitleLink" | false)[],
    base: StyleProp<TextStyle>,
  ) => StyleProp<TextStyle>;
  base: StyleProp<TextStyle>;
  testID: string;
}) => {
  const styles = useStyles();
  const { touch } = useResponsive();
  const { hovered, pressed, focusVisible, interactionProps } = useInteraction();
  const focusRing = useFocusRing(focusVisible);
  const link = getLinkProps(target);
  const words = (
    <Text
      tone={link ? "accent" : "muted"}
      numberOfLines={lines}
      style={slot(
        ["subtitle", link !== undefined && "subtitleLink"],
        [base, link && (hovered || pressed) && styles.underlined],
      )}
    >
      {children}
    </Text>
  );
  if (!link) return words;
  return (
    <Pressable
      {...interactionProps}
      {...link}
      aria-label={children}
      style={[styles.link, touch && styles.linkTouch, focusRing]}
      testID={testID}
    >
      {words}
    </Pressable>
  );
};

const useStyles = createThemedStyles(({ radii }) => ({
  link: { alignSelf: "flex-start", borderRadius: radii.sm, maxWidth: "100%" },
  // The press area reaches into the space around the words, so they stay in place.
  linkTouch: { marginVertical: -12, paddingVertical: 12 },
  underlined: { textDecorationLine: "underline" },
}));
