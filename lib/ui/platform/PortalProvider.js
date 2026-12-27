"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { createContext, useContext, useId, useLayoutEffect, useState, } from "react";
import { StyleSheet, View } from "react-native";
import { ThemeContext, useThemeContext } from "../theme/ThemeContext.js";
import { createPortalStore, PortalHost } from "./portalStore.js";
const PortalContext = createContext(null);
/** Native overlays render as the last children of the app root. */
export const PortalProvider = ({ children }) => {
    const [store] = useState(createPortalStore);
    return (_jsx(PortalContext.Provider, { value: store, children: _jsxs(View, { style: styles.root, children: [children, _jsx(PortalHost, { store: store })] }) }));
};
export const Portal = ({ children }) => {
    const store = useContext(PortalContext);
    if (!store)
        throw new Error("Overlays must render inside <UIProvider>.");
    const id = useId();
    const theme = useThemeContext();
    useLayoutEffect(() => {
        store.set(id, _jsx(ThemeContext.Provider, { value: theme, children: _jsx(View, { style: styles.layer, children: children }) }));
    });
    useLayoutEffect(() => () => store.remove(id), [store, id]);
    return null;
};
const styles = StyleSheet.create({
    root: { flex: 1 },
    layer: { ...StyleSheet.absoluteFill, pointerEvents: "box-none" },
});
