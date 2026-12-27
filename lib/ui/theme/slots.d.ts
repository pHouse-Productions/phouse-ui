import { type ColorValue, type StyleProp, type ViewStyle } from "react-native";
import type { ComponentName, ComponentSlots, ComponentStyles, IconStyle, SlotStyles } from "../tokens/componentSlots.js";
/**
 * One part's styles, weakest first: base, theme, the `styles` prop, then the
 * root-only `style` prop.
 *
 * A part in a variant or state has several slots, plainest first, such as
 * `["root", "primary"]`. Each layer applies all of them before the next layer
 * starts, so `styles.root` still beats a theme's `primary`.
 *
 * React Native lets `paddingLeft` beat a later `padding`. Here the later layer
 * always wins, so a shorthand clears the narrower values under it.
 */
export declare const resolveSlotStyles: <Slots, Slot extends keyof Slots>(slot: Slot | readonly (Slot | false)[], layers: {
    base?: StyleProp<Slots[Slot]>;
    theme?: SlotStyles<Slots>;
    styles?: SlotStyles<Slots>;
    style?: StyleProp<Slots[Slot]>;
}) => StyleProp<Slots[Slot]>;
/** Styles one part. Only a component's root passes `style`. */
export type SlotResolver<Name extends ComponentName> = <Slot extends keyof ComponentSlots[Name]>(slot: Slot | readonly (Slot | false)[], base?: StyleProp<ComponentSlots[Name][Slot]>, style?: StyleProp<ComponentSlots[Name][Slot]>) => StyleProp<ComponentSlots[Name][Slot]>;
/**
 * Binds a component's theme and prop overrides to its slots.
 *
 * `inherits` names a component this one should look like. Slots they share start
 * from the theme's styles for it, so a theme with underlined selects also
 * underlines date fields.
 */
export declare const useSlots: <Name extends ComponentName>(component: Name, styles: ComponentStyles<Name> | undefined, inherits?: ComponentName) => SlotResolver<Name>;
/** Props every styled component shares. */
export type SlotProps<Name extends ComponentName> = {
    /** Styles for single parts. They win over the theme. */
    styles?: ComponentStyles<Name>;
    /** Styles for the root. They win over `styles.root`. */
    style?: StyleProp<ViewStyle>;
};
/** Splits an icon slot into its frame style and the icon's color. */
export declare const splitIconStyle: (style: StyleProp<IconStyle>, fallback: string) => {
    frame: ViewStyle;
    color: ColorValue;
};
