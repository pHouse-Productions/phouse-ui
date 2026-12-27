"use client";
import { jsx as _jsx } from "react/jsx-runtime";
import { createContext, useContext, useId, useLayoutEffect, useState, } from "react";
import { View } from "react-native";
import { ThemeContext, useThemeContext } from "../theme/ThemeContext.js";
import { Portal } from "./PortalProvider";
import { createPortalStore, PortalHost } from "./portalStore.js";
import { useInsets } from "./useInsets.js";
const ScreenEdgeContext = createContext(null);
/**
 * Lets something deep in a scrolling page stay at the edge of the screen it
 * belongs to. It leaves together with that screen, which an overlay does not.
 */
export const ScreenEdgeProvider = ({ children, }) => {
    const [store] = useState(createPortalStore);
    return (_jsx(ScreenEdgeContext.Provider, { value: store, children: children(_jsx(PortalHost, { store: store })) }));
};
const Pinned = ({ store, children, }) => {
    const id = useId();
    const theme = useThemeContext();
    useLayoutEffect(() => {
        store.set(id, _jsx(ThemeContext.Provider, { value: theme, children: children }));
    });
    useLayoutEffect(() => () => store.remove(id), [store, id]);
    return null;
};
/**
 * Floats something over the bottom edge of the nearest `KeyboardSafeView`, or of
 * the app without one. Both keep it above the Home Indicator.
 */
export const PinToBottom = ({ children }) => {
    const store = useContext(ScreenEdgeContext);
    const insets = useInsets();
    const place = (bottom) => (_jsx(View, { style: [styles.edge, { bottom: bottom + edgeGap }], children: children }));
    // The safe view already ends above the Home Indicator and the keyboard.
    return store ? (_jsx(Pinned, { store: store, children: place(0) })) : (_jsx(Portal, { children: place(insets.bottom) }));
};
/** Between a floating bar and the edge under it. */
export const edgeGap = 12;
const styles = {
    edge: {
        left: edgeGap,
        pointerEvents: "box-none",
        position: "absolute",
        right: edgeGap,
    },
};
