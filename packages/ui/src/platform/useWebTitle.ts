import { useEffect, type RefObject } from "react";
import { toElement } from "./web";

/** The browser's own tooltip. React Native Web has no `title` prop to pass on. */
export const useWebTitle = (
  ref: RefObject<unknown>,
  title: string | undefined,
) => {
  useEffect(() => {
    const element = toElement(ref.current);
    if (!element || !title) return;
    element.title = title;
    return () => element.removeAttribute("title");
  }, [ref, title]);
};
