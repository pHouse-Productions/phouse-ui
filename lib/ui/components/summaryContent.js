"use client";
import { jsx as _jsx } from "react/jsx-runtime";
import { Children } from "react";
import { Text } from "./Text.js";
const isWords = (node) => typeof node === "string" || typeof node === "number";
/** False when there is nothing to see, such as `""` or `false`. */
export const hasContent = (node) => Children.toArray(node).some((child) => child !== "");
/** Bare words crash outside a `Text` on phones, so they get one. */
export const SummaryContent = ({ children }) => Children.toArray(children).every(isWords)
    ? hasContent(children) && _jsx(Text, { children: children })
    : children;
