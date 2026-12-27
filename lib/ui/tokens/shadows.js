"use client";
import { parseHex } from "./contrast.js";
export const shadowTokenNames = ["none", "sm", "md", "lg"];
export const noShadow = {
    boxShadow: "none",
    shadowOpacity: 0,
    elevation: 0,
};
/** Builds the web and native forms of a shadow from one set of numbers. */
export const createShadow = ({ color, opacity, x = 0, y, blur, 
// Android depth is always blurred, so a solid shadow has none.
elevation = blur === 0 ? 0 : Math.round(y / 2), }) => {
    const channels = parseHex(color).join(", ");
    const ink = opacity === 1 ? color : `rgba(${channels}, ${opacity})`;
    return {
        boxShadow: `${x}px ${y}px ${blur}px ${ink}`,
        shadowColor: color,
        shadowOffset: { width: x, height: y },
        shadowOpacity: opacity,
        // CSS blur covers both sides of the edge. Native radius covers one.
        shadowRadius: blur / 2,
        elevation,
    };
};
