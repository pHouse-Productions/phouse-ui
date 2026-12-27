"use client";
import { useId, useRef, useState } from "react";
import { isIos } from "../platform/web.js";
import { getFocusTarget, getReturnKey, } from "./focusChain.js";
/**
 * Next, Next, Done. The return key moves through a form's text fields, and
 * `getToolbarProps` wires a `KeyboardToolbar` for the fields it cannot help.
 */
export const useFocusChain = ({ fields, onDone, moveOnReturn = true, }) => {
    const toolbarId = useId();
    const inputs = useRef(new Map());
    const [focused, setFocused] = useState(null);
    const focus = (name) => {
        if (name !== null)
            inputs.current.get(name)?.focus();
    };
    const target = (step) => getFocusTarget(fields, focused, step);
    return {
        /** The field that had focus last. */
        focused,
        focus,
        /** Spread on each `Input` or `TextArea`. */
        getInputProps: (name) => {
            const returnKey = getReturnKey(fields, name);
            return {
                ref: (node) => {
                    if (node)
                        inputs.current.set(name, node);
                    else
                        inputs.current.delete(name);
                },
                onFocus: () => setFocused(name),
                ...(isIos && { inputAccessoryViewID: toolbarId }),
                ...(returnKey !== "default" && {
                    returnKeyType: moveOnReturn ? returnKey : "done",
                    // Moving on must not close the keyboard between two fields.
                    submitBehavior: moveOnReturn && returnKey === "next"
                        ? "submit"
                        : "blurAndSubmit",
                    onSubmitEditing: () => {
                        if (moveOnReturn && returnKey === "next")
                            focus(getFocusTarget(fields, name, 1));
                        else
                            onDone?.();
                    },
                }),
            };
        },
        /** Spread on one `KeyboardToolbar` next to the fields. */
        getToolbarProps: () => ({
            id: toolbarId,
            onPrevious: () => focus(target(-1)),
            onNext: () => focus(target(1)),
            canGoPrevious: target(-1) !== null,
            canGoNext: target(1) !== null,
        }),
    };
};
