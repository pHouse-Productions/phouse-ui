import type { StyleProp, ViewStyle } from "react-native";
import type { ControlSize } from "../tokens/scales.js";
import type { HeaderAction } from "./actionModel.js";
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
