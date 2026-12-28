import type { GestureResponderEvent } from "react-native";
export type LinkTarget = {
    onPress?: () => void;
    /**
     * Makes it a real link on the web. A plain click still runs `onPress` when there is
     * one. iOS and Android need `onPress`.
     */
    href?: string;
};
/**
 * What makes a `Pressable` a link or a button, or undefined when a press has nothing
 * to do. A link leaves modified clicks to the browser, and every click when there is no
 * `onPress`.
 */
export declare const getLinkProps: ({ href, onPress }: LinkTarget) => {
    role: "button";
    onPress: () => void;
    href?: undefined;
} | {
    href: string;
    role: "link";
    onPress: (event: GestureResponderEvent) => void;
} | undefined;
