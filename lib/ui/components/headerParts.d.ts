import { type StyleProp, type TextStyle, type ViewStyle } from "react-native";
import type { ControlSize } from "../tokens/scales.js";
import type { HeaderAction } from "./actionModel.js";
import { type LinkTarget } from "./linkProps.js";
import { type HeadingProps } from "./Text.js";
export type AiHeaderAction = Omit<HeaderAction, "priority" | "destructive">;
/** Opens the assistant. Compact headers show only the icon. */
export declare const AiActionButton: ({ action: { label, icon, variant, ...action }, compact, size, defaultTestID, style, }: {
    action: AiHeaderAction;
    compact: boolean;
    size?: ControlSize;
    defaultTestID?: string;
    style?: StyleProp<ViewStyle>;
}) => import("react").JSX.Element;
/** Truncates when `lines` is set and shows the full title on hover when clipped. */
export declare const HeaderTitle: ({ level, lines, style, testID, children, }: {
    level: 1 | 2;
    lines?: number;
    style?: HeadingProps["style"];
    testID: string;
    children: string;
}) => import("react").JSX.Element;
/** Plain words, or a link to what they name, such as the record's client. */
export declare const HeaderSubtitle: ({ children, lines, slot, base, testID, ...target }: LinkTarget & {
    children: string;
    lines?: number;
    slot: (slot: readonly ("subtitle" | "subtitleLink" | false)[], base: StyleProp<TextStyle>) => StyleProp<TextStyle>;
    base: StyleProp<TextStyle>;
    testID: string;
}) => import("react").JSX.Element;
