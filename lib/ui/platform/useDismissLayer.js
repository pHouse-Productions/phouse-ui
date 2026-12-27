"use client";
import { useEffect, useEffectEvent } from "react";
import { BackHandler } from "react-native";
import { isWeb } from "./web.js";
const layers = [];
/** True while a dialog, menu or picker is open and wants the next back press. */
export const hasOpenLayer = () => layers.length > 0;
/**
 * The one place that handles Escape and the Android back button. Only the
 * newest open layer closes, so a picker inside a dialog closes first.
 */
export const useDismissLayer = (options) => {
    const { active } = options;
    const dismiss = useEffectEvent(options.onDismiss);
    const trapsTab = options.onTab !== undefined;
    const handleTab = useEffectEvent((event) => options.onTab?.(event));
    useEffect(() => {
        if (!active)
            return;
        const layer = {
            onTab: trapsTab ? (event) => handleTab(event) : undefined,
        };
        layers.push(layer);
        const removeLayer = () => {
            layers.splice(layers.indexOf(layer), 1);
        };
        if (!isWeb) {
            const subscription = BackHandler.addEventListener("hardwareBackPress", () => {
                if (layers.at(-1) !== layer)
                    return false;
                dismiss();
                return true;
            });
            return () => {
                subscription.remove();
                removeLayer();
            };
        }
        if (typeof document === "undefined")
            return removeLayer;
        const onKeyDown = (event) => {
            if (event.key === "Escape" && layers.at(-1) === layer) {
                event.preventDefault();
                event.stopImmediatePropagation();
                dismiss();
            }
            else if (event.key === "Tab" &&
                layers.findLast(({ onTab }) => onTab) === layer)
                layer.onTab?.(event);
        };
        document.addEventListener("keydown", onKeyDown, true);
        return () => {
            document.removeEventListener("keydown", onKeyDown, true);
            removeLayer();
        };
    }, [active, trapsTab]);
};
