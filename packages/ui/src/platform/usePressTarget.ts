import {
  useCallback,
  useEffect,
  useRef,
  type Ref,
  type RefCallback,
} from "react";
import type {
  GestureResponderEvent,
  PressableProps,
  ViewInstance,
} from "react-native";
import { useWebTitle } from "./useWebTitle";
import { isWeb, toElement } from "./web";

/** Gets the event of the press. Code that presses by itself may have none. */
export type PressHandler = (event?: GestureResponderEvent) => void;

type PressTarget = {
  /** The button is off, yet a phone still sends it the touch. */
  holdsTouch: boolean;
  targetProps: Pick<PressableProps, "disabled" | "aria-disabled"> & {
    ref: RefCallback<ViewInstance>;
  };
  /** Runs `press` unless the button is off. */
  handlePress: (
    press: PressHandler | undefined,
  ) => (event: GestureResponderEvent) => void;
};

/**
 * What `Button` and `IconButton` share besides their looks: a tooltip, and presses
 * that stay with the button.
 *
 * A button that is off takes no presses, so they would reach the row behind it. With
 * `stopPropagation` the browser's click ends here, and a phone's touch does too.
 */
export const usePressTarget = ({
  ref,
  title,
  stopPropagation,
  inactive,
}: {
  ref: Ref<ViewInstance> | undefined;
  title: string | undefined;
  stopPropagation: boolean;
  /** Disabled or loading. */
  inactive: boolean;
}): PressTarget => {
  const own = useRef<ViewInstance | null>(null);
  const attach: RefCallback<ViewInstance> = useCallback(
    (node: ViewInstance | null) => {
      own.current = node;
      if (typeof ref === "function") return ref(node);
      if (ref) ref.current = node;
    },
    [ref],
  );
  useWebTitle(own, title);

  const swallows = stopPropagation && inactive;
  useEffect(() => {
    const element = toElement(own.current);
    if (!element || !swallows) return;
    const stop = (event: Event) => event.stopPropagation();
    element.addEventListener("click", stop);
    return () => element.removeEventListener("click", stop);
  }, [swallows]);

  // A disabled Pressable lets a touch through, so on a phone it stays on and does
  // nothing.
  const holdsTouch = swallows && !isWeb;
  return {
    holdsTouch,
    targetProps: {
      ref: attach,
      // Even `false` here would replace what `aria-disabled` tells a screen reader.
      ...(holdsTouch ? { "aria-disabled": true } : { disabled: inactive }),
    },
    handlePress:
      (press: PressHandler | undefined) => (event: GestureResponderEvent) => {
        if (stopPropagation) event.stopPropagation();
        if (!inactive) press?.(event);
      },
  };
};
