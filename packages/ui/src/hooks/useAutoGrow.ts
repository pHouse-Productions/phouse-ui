import {
  useEffectEvent,
  useLayoutEffect,
  useRef,
  useState,
  type RefObject,
} from "react";
import type { LayoutChangeEvent } from "react-native";
import { toElement } from "../platform/web";

/**
 * The height a text area needs for its text. A browser has to be asked, and answers
 * before it paints, so nothing jumps. Null on a phone, which sizes the field itself.
 */
export const useAutoGrow = ({
  inputRef,
  enabled,
  text,
  lineHeight,
}: {
  inputRef: RefObject<unknown>;
  enabled: boolean;
  text: string;
  lineHeight: number;
}) => {
  const [height, setHeight] = useState<number | null>(null);
  const measuredWidth = useRef<number | null>(null);
  const measure = () => {
    const field = toElement(inputRef.current);
    // A hidden field has no width, and every letter would get its own line.
    if (!enabled || !field || field.offsetWidth === 0) return;
    const frame = field.parentElement;
    const before = [frame?.style.height ?? "", field.style.height] as const;
    // The frame keeps its height meanwhile, or the page could scroll.
    if (frame) frame.style.height = `${frame.offsetHeight}px`;
    field.style.height = "0px";
    const needed = field.scrollHeight;
    field.style.height = before[1];
    if (frame) frame.style.height = before[0];
    setHeight(needed);
  };
  const measureText = useEffectEvent(measure);
  useLayoutEffect(() => measureText(), [enabled, text, lineHeight]);
  return {
    height: enabled ? height : null,
    /** For the frame. A new width breaks the lines in other places. */
    onLayout: ({ nativeEvent }: LayoutChangeEvent) => {
      const { width } = nativeEvent.layout;
      if (width === measuredWidth.current) return;
      measuredWidth.current = width;
      measure();
    },
  };
};
