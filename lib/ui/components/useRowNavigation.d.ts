import { type RefCallback } from "react";
import type { ViewInstance } from "react-native";
/** What one row needs to be found, focused and scrolled to. */
export type RowNavigation = {
    /** Goes on the row's outer box. */
    frameRef?: RefCallback<ViewInstance>;
    /** The arrow keys work. A row that nothing opens then takes the focus itself. */
    hasKeys: boolean;
    /** Tab stops here, in a list whose rows take the focus themselves. */
    isTabStop: boolean;
};
/** Marks the part of a row that takes the focus, away from the buttons beside it. */
export declare const rowFocusMark: object;
/** Keeps the open row in view, and moves between rows with the arrow keys. */
export declare const useRowNavigation: ({ ids, activeId, view, keepVisible, onChange, }: {
    /** The rows on screen, in order. */
    ids: readonly string[];
    activeId: string | null;
    view: "table" | "cards";
    keepVisible: boolean;
    onChange: ((id: string) => void) | undefined;
}) => {
    listProps: object;
    getRowNavigation: (id: string) => RowNavigation;
};
