import { type RefObject } from "react";
import type { ViewInstance } from "react-native";
/**
 * Shared modal behavior. Render it as a sibling before the panel, inside the
 * portal, so it mounts with the panel and before any overlay the panel holds.
 * Focus moves in on open, stays inside, and returns on close.
 */
export declare const OverlayLayer: ({ visible, onDismiss, containerRef, }: {
    visible: boolean;
    onDismiss: () => void;
    containerRef: RefObject<ViewInstance | null>;
}) => null;
