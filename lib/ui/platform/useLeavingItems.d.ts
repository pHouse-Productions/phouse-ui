type Item = {
    readonly id: string;
};
type Entry<T> = {
    item: T;
    isLeaving: boolean;
    isNew: boolean;
};
/**
 * Keeps an item that was taken out of a list until its exit ends. The items there
 * from the start are not new, so only later ones need to move in.
 */
export declare const useLeavingItems: <T extends Item>(current: readonly T[]) => {
    items: readonly Entry<T>[];
    /** Call it when a leaving item is out of sight. */
    remove: (id: string) => void;
};
/** The new list in its own order, with leaving items after the one before them. */
export declare const mergeEntries: <T extends Item>(before: readonly Entry<T>[], current: readonly T[]) => Entry<T>[];
export {};
