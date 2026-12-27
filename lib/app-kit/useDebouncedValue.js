"use client";
import { useEffect, useState } from "react";
/**
 * The value once it stops changing. Clearing the text, or a delay of 0, counts at
 * once.
 */
export const useDebouncedValue = (value, delayMs) => {
    const [settled, setSettled] = useState(value);
    const isInstant = value === "" || delayMs <= 0;
    if (isInstant && settled !== value)
        setSettled(value);
    useEffect(() => {
        if (settled === value)
            return;
        const timer = setTimeout(() => setSettled(value), delayMs);
        return () => clearTimeout(timer);
    }, [value, settled, delayMs]);
    return isInstant ? value : settled;
};
