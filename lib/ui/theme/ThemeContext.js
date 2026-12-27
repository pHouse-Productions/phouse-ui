"use client";
import { createContext, useContext } from "react";
export const ThemeContext = createContext(null);
export const useThemeContext = () => {
    const value = useContext(ThemeContext);
    if (!value)
        throw new Error("pHouse UI components must render inside <UIProvider>.");
    return value;
};
