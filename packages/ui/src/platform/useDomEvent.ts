import { useEffect, useEffectEvent, type RefObject } from "react";
import { toElement } from "./web";

/**
 * Listens to a browser event React Native Web does not pass on, such as `drop`
 * or `paste`. Does nothing on a phone.
 */
export const useDomEvent = <Type extends keyof HTMLElementEventMap>(
  ref: RefObject<unknown>,
  type: Type,
  onEvent: (event: HTMLElementEventMap[Type]) => void,
) => {
  const handle = useEffectEvent(onEvent);
  useEffect(() => {
    const element = toElement(ref.current);
    if (!element) return;
    const listener = (event: HTMLElementEventMap[Type]) => handle(event);
    element.addEventListener(type, listener);
    return () => element.removeEventListener(type, listener);
  }, [ref, type]);
};
