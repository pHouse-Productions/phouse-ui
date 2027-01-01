"use client";
import { Platform } from "react-native";
import { opensElsewhere } from "./sideMenuModel.js";
/**
 * What makes a `Pressable` a link or a button, or undefined when a press has nothing
 * to do. A link leaves modified clicks to the browser, and every click when there is no
 * `onPress`.
 */
export const getLinkProps = ({ href, onPress }) => {
    if (Platform.OS !== "web" || !href)
        return onPress && { role: "button", onPress: () => onPress() };
    return {
        href,
        role: "link",
        onPress: (event) => {
            if (!onPress || opensElsewhere(event))
                return;
            event.preventDefault();
            onPress();
        },
    };
};
