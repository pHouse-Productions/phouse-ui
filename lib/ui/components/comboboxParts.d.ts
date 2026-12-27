import { type StyleProp, type TextStyle, type ViewStyle } from "react-native";
import type { ComboboxState } from "../hooks/useCombobox.js";
/** What the search is doing: loading, or a problem with a way to try again. */
export declare const SearchStatus: ({ combobox: { isSearching, error, createError, retry }, frameStyle, textStyle, }: {
    combobox: ComboboxState;
    /** Adds the owner's slot styles to the line and to its words. */
    frameStyle: (base: StyleProp<ViewStyle>) => StyleProp<ViewStyle>;
    textStyle: (base: StyleProp<TextStyle>) => StyleProp<TextStyle>;
}) => import("react").JSX.Element | null;
export declare const CreateRow: ({ combobox, label, frameStyle, labelStyle, }: {
    combobox: ComboboxState;
    label: string;
    /** Adds the owner's slot styles to the row and to its words. */
    frameStyle: (active: boolean, base: StyleProp<ViewStyle>) => StyleProp<ViewStyle>;
    labelStyle: (base: StyleProp<TextStyle>) => StyleProp<TextStyle>;
}) => import("react").JSX.Element;
