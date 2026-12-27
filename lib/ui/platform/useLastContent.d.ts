import { type ReactNode } from "react";
/**
 * What to draw while something closes. An owner often drops the content in the
 * same moment, such as an error that is gone, so the last one stays until then.
 */
export declare const useLastContent: (visible: boolean, content: ReactNode) => ReactNode;
