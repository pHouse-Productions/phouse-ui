import { useId, useRef, useState } from "react";
import type { TextInputInstance } from "react-native";
import { isIos } from "../platform/web";
import {
  getFocusTarget,
  getReturnKey,
  type FocusChainField,
} from "./focusChain";

export type UseFocusChainOptions<Name extends string> = {
  /** Every field in reading order. Disabled and non-text ones are skipped. */
  fields: readonly FocusChainField<Name>[];
  /** Runs for the return key on the last field. */
  onDone?: () => void;
  /** Set false when Return should finish from any field, as in a browser. */
  moveOnReturn?: boolean;
};

/**
 * Next, Next, Done. The return key moves through a form's text fields, and
 * `getToolbarProps` wires a `KeyboardToolbar` for the fields it cannot help.
 */
export const useFocusChain = <Name extends string>({
  fields,
  onDone,
  moveOnReturn = true,
}: UseFocusChainOptions<Name>) => {
  const toolbarId = useId();
  const inputs = useRef(new Map<Name, TextInputInstance>());
  const [focused, setFocused] = useState<Name | null>(null);

  const focus = (name: Name | null) => {
    if (name !== null) inputs.current.get(name)?.focus();
  };
  const target = (step: 1 | -1) => getFocusTarget(fields, focused, step);

  return {
    /** The field that had focus last. */
    focused,
    focus,
    /** Spread on each `Input` or `TextArea`. */
    getInputProps: (name: Name) => {
      const returnKey = getReturnKey(fields, name);
      return {
        ref: (node: TextInputInstance | null) => {
          if (node) inputs.current.set(name, node);
          else inputs.current.delete(name);
        },
        onFocus: () => setFocused(name),
        ...(isIos && { inputAccessoryViewID: toolbarId }),
        ...(returnKey !== "default" && {
          returnKeyType: moveOnReturn ? returnKey : ("done" as const),
          // Moving on must not close the keyboard between two fields.
          submitBehavior:
            moveOnReturn && returnKey === "next"
              ? ("submit" as const)
              : ("blurAndSubmit" as const),
          onSubmitEditing: () => {
            if (moveOnReturn && returnKey === "next")
              focus(getFocusTarget(fields, name, 1));
            else onDone?.();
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
