"use client";
import { useContext } from "react";
import { StyleSheet } from "react-native";
import { SafeAreaInsetsContext } from "react-native-safe-area-context";
const noInsets = { top: 0, right: 0, bottom: 0, left: 0 };
export const useInsets = () => useContext(SafeAreaInsetsContext) ?? noInsets;
/**
 * Adds safe areas to whatever padding a style ends up with, so a custom style
 * never puts controls under a notch. Name only the edges the box touches.
 */
export const padForInsets = (style, insets) => {
    const flat = StyleSheet.flatten(style) ?? {};
    const { padding, paddingHorizontal = padding, paddingVertical = padding, } = flat;
    const add = (own, inset = 0) => typeof own === "number" || own === undefined ? (own ?? 0) + inset : own;
    return {
        ...flat,
        paddingTop: add(flat.paddingTop ?? paddingVertical, insets.top),
        paddingRight: add(flat.paddingRight ?? paddingHorizontal, insets.right),
        paddingBottom: add(flat.paddingBottom ?? paddingVertical, insets.bottom),
        paddingLeft: add(flat.paddingLeft ?? paddingHorizontal, insets.left),
    };
};
