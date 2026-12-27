import {
  Children,
  createContext,
  Fragment,
  isValidElement,
  type ReactNode,
} from "react";
import { StyleSheet, View, type ViewStyle } from "react-native";
import { useSlots, type SlotProps } from "../theme/slots";
import { createThemedStyles } from "../theme/ThemeProvider";
import { getDensityScale } from "../tokens/density";
import { Heading, Text } from "./Text";

/** Side padding of the rows. Null outside a group. */
export const SettingsInsetContext = createContext<number | null>(null);

export type SettingsGroupProps = SlotProps<"SettingsGroup"> & {
  /** `SettingsRow`s, or anything else, with a line between each. */
  children: ReactNode;
  title?: string;
  description?: string;
  /** A note below the group, such as what a setting affects. */
  footer?: string;
};

const toNumber = (value: ViewStyle[keyof ViewStyle]) =>
  typeof value === "number" ? value : 0;

/** Related settings in one frame, which looks like the theme's cards. */
export const SettingsGroup = ({
  children,
  title,
  description,
  footer,
  styles: slotStyles,
  style,
}: SettingsGroupProps) => {
  const styles = useStyles();
  const slot = useSlots("SettingsGroup", slotStyles);
  const cardSlot = useSlots("Card", undefined);
  const surface = slot(
    "surface",
    cardSlot(["root", "default"], styles.surface),
  );
  const frame: ViewStyle = StyleSheet.flatten(surface) ?? {};
  // A theme whose cards have no sides lines its rows up with the page.
  const content: ViewStyle =
    StyleSheet.flatten(cardSlot("content", styles.content)) ?? {};
  const inset = toNumber(content.paddingHorizontal ?? content.padding);
  const rows = Children.toArray(children);
  return (
    <View
      role="group"
      aria-label={title}
      style={slot("root", styles.root, style)}
    >
      {(title || description) && (
        <View style={styles.heading}>
          {title && (
            <Heading level={3} style={slot("title")}>
              {title}
            </Heading>
          )}
          {description && (
            <Text
              variant="label"
              tone="muted"
              style={slot("description", styles.quiet)}
            >
              {description}
            </Text>
          )}
        </View>
      )}
      <View style={surface}>
        {/* Clips the rows' hover color to the corners, but not the shadow. */}
        <View
          style={{
            borderRadius: Math.max(
              0,
              toNumber(frame.borderRadius) - toNumber(frame.borderWidth),
            ),
            overflow: "hidden",
          }}
        >
          <SettingsInsetContext.Provider value={inset}>
            {rows.map((row, index) => (
              <Fragment key={isValidElement(row) ? row.key : index}>
                {index > 0 && (
                  <View
                    style={slot("divider", [
                      styles.divider,
                      { marginHorizontal: inset },
                    ])}
                  />
                )}
                {row}
              </Fragment>
            ))}
          </SettingsInsetContext.Provider>
        </View>
      </View>
      {footer && (
        <Text
          variant="label"
          tone="subtle"
          style={slot("footer", styles.quiet)}
        >
          {footer}
        </Text>
      )}
    </View>
  );
};

const useStyles = createThemedStyles(
  ({ borders, colors, density, radii, spacing }) => ({
    root: { alignSelf: "stretch", gap: spacing.sm },
    heading: { gap: spacing.xxs },
    quiet: { fontWeight: "400" },
    surface: {
      backgroundColor: colors.surface,
      borderColor: colors.border,
      borderRadius: radii.lg,
      borderWidth: borders.width,
    },
    content: { paddingHorizontal: getDensityScale(density).space(spacing.lg) },
    divider: { backgroundColor: colors.border, height: borders.width },
  }),
);
