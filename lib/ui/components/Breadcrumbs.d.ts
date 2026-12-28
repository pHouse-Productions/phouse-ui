import { type StyleProp } from "react-native";
import type { ComponentSlots } from "../tokens/componentSlots.js";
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
type Slot = <Name extends CrumbSlot>(slot: Name | readonly (Name | false)[], base?: StyleProp<ComponentSlots["ScreenHeader"][Name]>) => StyleProp<ComponentSlots["ScreenHeader"][Name]>;
/** Where a screen sits, from the top. */
export declare const Breadcrumbs: ({ items, slot, }: {
    items: readonly Breadcrumb[];
    slot: Slot;
}) => import("react").JSX.Element;
export {};
