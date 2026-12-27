import {
  Children,
  createContext,
  isValidElement,
  useContext,
  useId,
  type ReactNode,
} from "react";
import { Pressable, StyleSheet, View, type ViewStyle } from "react-native";
import { useControllableState } from "../platform/useControllableState";
import { useFocusRing, useInteraction } from "../platform/useInteraction";
import { useCssTransition } from "../platform/useMotion";
import { useResponsive } from "../platform/useResponsive";
import { webProps } from "../platform/web";
import { useSlots, type SlotProps, type SlotResolver } from "../theme/slots";
import { createThemedStyles, useTheme } from "../theme/ThemeProvider";
import { getDensityScale } from "../tokens/density";
import { textSize } from "../tokens/scales";
import { Chevron } from "./Chevron";
import { Collapsible } from "./Collapsible";
import type { IconComponent } from "./icon";
import { SlotIcon } from "./SlotIcon";
import { Text } from "./Text";

type AccordionContextValue = {
  openValues: readonly string[];
  toggle: (value: string) => void;
  slot: SlotResolver<"Accordion">;
  /** Side padding, the same as the theme's cards. */
  inset: number;
  headingLevel: number;
};
const AccordionContext = createContext<AccordionContextValue | null>(null);

export type AccordionProps = SlotProps<"Accordion"> & {
  /** `AccordionItem`s. */
  children: ReactNode;
  /** Lets several items stay open. Otherwise opening one closes the other. */
  multiple?: boolean;
  /** Controls the open items. Leave it out to let the accordion own them. */
  value?: readonly string[];
  defaultValue?: readonly string[];
  onValueChange?: (value: readonly string[]) => void;
  /** The level of each header in the page's outline. Defaults to 3. */
  headingLevel?: 2 | 3 | 4 | 5 | 6;
  testID?: string;
};

const toNumber = (value: ViewStyle[keyof ViewStyle]) =>
  typeof value === "number" ? value : 0;

/** Sections that open and close under their headers, in one frame. */
export const Accordion = ({
  children,
  multiple = false,
  value,
  defaultValue = [],
  onValueChange,
  headingLevel = 3,
  testID,
  styles: slotStyles,
  style,
}: AccordionProps) => {
  const styles = useStyles();
  const slot = useSlots("Accordion", slotStyles);
  const cardSlot = useSlots("Card", undefined);
  const [openValues, setOpenValues] = useControllableState(
    value,
    defaultValue,
    onValueChange,
  );
  const root = slot("root", cardSlot(["root", "default"], styles.root), style);
  const frame: ViewStyle = StyleSheet.flatten(root) ?? {};
  const card: ViewStyle =
    StyleSheet.flatten(cardSlot("content", styles.cardContent)) ?? {};
  const toggle = (item: string) => {
    const others = openValues.filter((open) => open !== item);
    if (others.length < openValues.length) setOpenValues(others);
    else setOpenValues(multiple ? [...openValues, item] : [item]);
  };
  return (
    <AccordionContext.Provider
      value={{
        openValues,
        toggle,
        slot,
        inset: toNumber(card.paddingHorizontal ?? card.padding),
        headingLevel,
      }}
    >
      <View style={root} testID={testID}>
        {/* Clips the headers' hover color to the corners, but not the shadow. */}
        <View
          style={{
            borderRadius: Math.max(
              0,
              toNumber(frame.borderRadius) - toNumber(frame.borderWidth),
            ),
            overflow: "hidden",
          }}
        >
          {Children.toArray(children).map((child, index) => (
            <FirstItemContext.Provider
              key={isValidElement(child) ? child.key : index}
              value={index === 0}
            >
              {child}
            </FirstItemContext.Provider>
          ))}
        </View>
      </View>
    </AccordionContext.Provider>
  );
};

/** The first item has no line above it. */
const FirstItemContext = createContext(true);

export type AccordionItemProps = {
  /** Names the item in the accordion's `value`. */
  value: string;
  title: string;
  subtitle?: string;
  icon?: IconComponent;
  /** Short content before the arrow, such as a `Badge`. No buttons. */
  accessory?: ReactNode;
  children: ReactNode;
  disabled?: boolean;
  /** Removes the content once it is closed. Its own state is lost then. */
  unmountOnCollapse?: boolean;
  testID?: string;
};

export const AccordionItem = ({
  value,
  title,
  subtitle,
  icon,
  accessory,
  children,
  disabled = false,
  unmountOnCollapse,
  testID,
}: AccordionItemProps) => {
  const accordion = useContext(AccordionContext);
  if (!accordion)
    throw new Error("AccordionItem must render inside <Accordion>.");
  const { openValues, toggle, slot, inset, headingLevel } = accordion;
  const isFirst = useContext(FirstItemContext);
  const { colors, density } = useTheme();
  const styles = useStyles();
  const { touch } = useResponsive();
  const { row } = getDensityScale(density);
  const { hovered, pressed, focusVisible, interactionProps } = useInteraction();
  const focusRing = useFocusRing(focusVisible, -2);
  const transition = useCssTransition("background-color", "fast");
  const contentId = useId();
  const open = openValues.includes(value);
  const ink = disabled ? colors.textSubtle : colors.text;
  const titleStyle = slot(
    ["title", open && "titleOpen"],
    [styles.title, { color: ink }],
  );
  const quietInk = disabled ? colors.textSubtle : colors.textMuted;
  const edge = { paddingHorizontal: inset };
  return (
    <View
      style={slot(
        ["item", open && "itemOpen"],
        [styles.item, isFirst && styles.itemFirst],
      )}
    >
      <View role="heading" {...webProps({ "aria-level": headingLevel })}>
        <Pressable
          {...interactionProps}
          {...webProps({ "aria-controls": contentId })}
          role="button"
          aria-label={title}
          aria-expanded={open}
          accessibilityHint={subtitle}
          disabled={disabled}
          onPress={() => toggle(value)}
          testID={testID}
          style={slot(
            [
              "header",
              hovered && !disabled && "headerHovered",
              pressed && !disabled && "headerPressed",
            ],
            [
              styles.header,
              edge,
              { minHeight: (touch ? row.touch : row.pointer) + 8 },
              transition,
              hovered && !disabled && styles.headerHovered,
              pressed && !disabled && styles.headerPressed,
              focusRing,
            ],
          )}
        >
          {icon && (
            <SlotIcon
              icon={icon}
              size={18}
              color={quietInk}
              style={slot("icon")}
            />
          )}
          <View style={styles.words}>
            <Text style={titleStyle}>{title}</Text>
            {subtitle && (
              <Text
                variant="label"
                tone={disabled ? "subtle" : "muted"}
                style={slot("subtitle", styles.subtitle)}
              >
                {subtitle}
              </Text>
            )}
          </View>
          {accessory}
          <Chevron
            open={open}
            size={16}
            color={quietInk}
            style={slot("chevron")}
          />
        </Pressable>
      </View>
      <Collapsible
        open={open}
        slide
        unmountOnCollapse={unmountOnCollapse}
        id={contentId}
        testID={testID && `${testID}-content`}
      >
        <View
          role="region"
          aria-label={title}
          style={slot("content", [styles.content, edge])}
        >
          {children}
        </View>
      </Collapsible>
    </View>
  );
};

const useStyles = createThemedStyles(
  ({ borders, colors, density, radii, spacing, typography }) => {
    const { space } = getDensityScale(density);
    return {
      root: {
        alignSelf: "stretch",
        backgroundColor: colors.surface,
        borderColor: colors.border,
        borderRadius: radii.lg,
        borderWidth: borders.width,
      },
      cardContent: { paddingHorizontal: space(spacing.lg) },
      item: { borderTopColor: colors.border, borderTopWidth: borders.width },
      itemFirst: { borderTopWidth: 0 },
      header: {
        alignItems: "center",
        flexDirection: "row",
        gap: spacing.md,
        paddingVertical: space(spacing.md),
      },
      headerHovered: { backgroundColor: colors.surfaceHover },
      headerPressed: { backgroundColor: colors.surfacePressed },
      words: { flex: 1, gap: spacing.xxs, minWidth: 0 },
      title: { fontWeight: "600", ...textSize(typography.control) },
      subtitle: { fontWeight: "400" },
      content: { paddingBottom: space(spacing.lg), paddingTop: spacing.xs },
    };
  },
);
