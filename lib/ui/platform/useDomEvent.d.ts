import { type RefObject } from "react";
/**
 * Listens to a browser event React Native Web does not pass on, such as `drop`
 * or `paste`. Does nothing on a phone.
 */
export declare const useDomEvent: <Type extends keyof HTMLElementEventMap>(ref: RefObject<unknown>, type: Type, onEvent: (event: HTMLElementEventMap[Type]) => void) => void;
