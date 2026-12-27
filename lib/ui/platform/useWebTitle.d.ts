import { type RefObject } from "react";
/** The browser's own tooltip. React Native Web has no `title` prop to pass on. */
export declare const useWebTitle: (ref: RefObject<unknown>, title: string | undefined) => void;
