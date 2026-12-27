export type FocusChainField<Name extends string = string> = {
    name: Name;
    /** Return adds a line here, so only the keyboard toolbar moves on. */
    multiline?: boolean;
    disabled?: boolean;
    /** Set false for controls without a keyboard, such as a switch or picker. */
    isText?: boolean;
};
/** The fields the keyboard can move through, in order. */
export declare const getFocusOrder: <Name extends string>(fields: readonly FocusChainField<Name>[]) => FocusChainField<Name>[];
/** The field one step away, or null at the ends and for unknown names. */
export declare const getFocusTarget: <Name extends string>(fields: readonly FocusChainField<Name>[], from: string | null, step: 1 | -1) => Name | null;
/** What the return key does: move on, finish, or add a line. */
export declare const getReturnKey: <Name extends string>(fields: readonly FocusChainField<Name>[], name: Name) => "next" | "done" | "default";
