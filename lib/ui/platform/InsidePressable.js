"use client";
import { createContext, useContext } from "react";
/**
 * True inside a row or card that opens on press. A browser cannot nest one
 * button in another, and a phone cannot tell which of the two was meant.
 */
export const InsidePressableContext = createContext(false);
/**
 * For cell content that is only sometimes interactive. Draw it as plain text or a
 * badge when this is true, and put its action in `rowActions` or the detail view.
 */
export const useInsidePressable = () => useContext(InsidePressableContext);
