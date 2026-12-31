"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { createContext, use, useContext, useId, useLayoutEffect, useMemo, useState, } from "react";
import { StyleSheet, View } from "react-native";
import { ThemeContext, useThemeContext } from "../theme/ThemeContext.js";
import { createPortalStore, PortalHost } from "./portalStore.js";
const PortalContext = createContext(null);
const noBridge = [];
/** Native overlays render as the last children of the app root. */
export const PortalProvider = ({ children, bridge = noBridge, }) => {
    const [store] = useState(createPortalStore);
    const portal = useMemo(() => ({ store, bridge }), [store, bridge]);
    return (_jsx(PortalContext.Provider, { value: portal, children: _jsxs(View, { style: styles.root, children: [children, _jsx(PortalHost, { store: store })] }) }));
};
export const Portal = ({ children }) => {
    const portal = useContext(PortalContext);
    if (!portal)
        throw new Error("Overlays must render inside <UIProvider>.");
    const { store, bridge } = portal;
    const id = useId();
    const theme = useThemeContext();
    // `use` may run in a loop, so the list can have any length. Like `useContext`, it
    // renders this again when a value changes, and the effect below passes that on.
    const bridged = [];
    for (const context of bridge)
        bridged.push({ context, value: use(context) });
    useLayoutEffect(() => {
        store.set(id, bridged.reduceRight((content, { context: Bridged, value }) => (_jsx(Bridged.Provider, { value: value, children: content })), _jsx(ThemeContext.Provider, { value: theme, children: _jsx(View, { style: styles.layer, children: children }) })));
    });
    useLayoutEffect(() => () => store.remove(id), [store, id]);
    return null;
};
const styles = StyleSheet.create({
    root: { flex: 1 },
    layer: { ...StyleSheet.absoluteFill, pointerEvents: "box-none" },
});
