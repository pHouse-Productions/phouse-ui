"use client";
import { useEffect, useRef, useState } from "react";
/**
 * The value and setter for a prop that may be controlled. The owner's value wins
 * when there is one, and every change is reported either way.
 */
export const resolveControllable = (options) => {
    const { controlled, own, setOwn, onChange } = options;
    return [
        controlled === undefined ? own : controlled,
        (next) => {
            if (controlled === undefined)
                setOwn(next);
            onChange?.(next);
        },
    ];
};
export const useControllableState = (controlled, initial, onChange) => {
    const [own, setOwn] = useState(initial);
    return resolveControllable({ controlled, own, setOwn, onChange });
};
/**
 * The same, with a setter that also takes a function of the current value. Two
 * changes in one event both count, as with `useState`.
 */
export const useControllableUpdates = (controlled, initial, onChange) => {
    const [value, setValue] = useControllableState(controlled, initial, onChange);
    const latest = useRef(value);
    useEffect(() => {
        latest.current = value;
    });
    const update = (change) => {
        latest.current =
            typeof change === "function" ? change(latest.current) : change;
        setValue(latest.current);
    };
    return [value, update];
};
