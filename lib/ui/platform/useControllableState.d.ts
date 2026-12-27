import { type SetStateAction } from "react";
/**
 * The value and setter for a prop that may be controlled. The owner's value wins
 * when there is one, and every change is reported either way.
 */
export declare const resolveControllable: <T>(options: {
    controlled: T | undefined;
    own: T;
    setOwn: (value: T) => void;
    onChange: ((value: T) => void) | undefined;
}) => readonly [T, (value: T) => void];
export declare const useControllableState: <T>(controlled: T | undefined, initial: T, onChange: ((value: T) => void) | undefined) => readonly [T, (value: T) => void];
/**
 * The same, with a setter that also takes a function of the current value. Two
 * changes in one event both count, as with `useState`.
 */
export declare const useControllableUpdates: <T extends object | null>(controlled: T | undefined, initial: T, onChange: ((value: T) => void) | undefined) => readonly [T, (change: SetStateAction<T>) => void];
