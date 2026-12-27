"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { StyleSheet, View, } from "react-native";
import { Collapsible } from "./Collapsible.js";
import { Text } from "./Text.js";
/** Label above, message below. Shared by every labelled control. */
export const Field = ({ label, helperText, error, required, messageId, onLabelPress, slots, children, }) => {
    const rootStyle = StyleSheet.flatten([styles.field, slots.root]) ?? {};
    const { gap } = rootStyle;
    const message = error || helperText;
    return (_jsxs(View, { style: rootStyle, children: [label && (_jsxs(Text, { variant: "label", onPress: onLabelPress, suppressHighlighting: true, style: slots.label, children: [label, required && (_jsx(Text, { variant: "label", tone: "danger", children: " *" }))] })), children, _jsx(Collapsible, { open: Boolean(message), gap: typeof gap === "number" ? gap : 0, slide: true, unmountOnCollapse: true, children: message && (_jsx(Text, { id: messageId, variant: "caption", tone: error ? "danger" : "subtle", role: error ? "alert" : undefined, style: slots.message, children: message })) })] }));
};
const styles = StyleSheet.create({
    field: { alignSelf: "stretch", gap: 6 },
});
