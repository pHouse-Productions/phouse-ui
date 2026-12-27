import type { StyleProp, ViewStyle } from "react-native";
import type { ComponentStyles } from "../tokens/componentSlots";
import type { FeedbackTone } from "./Banner";

export type ToastInput = {
  title: string;
  description?: string;
  tone?: FeedbackTone;
  /** Milliseconds on screen. Use `null` to keep it until dismissed. */
  duration?: number | null;
  styles?: ComponentStyles<"Toast">;
  style?: StyleProp<ViewStyle>;
};

export type Toast = {
  id: string;
  title: string;
  description: string | undefined;
  tone: FeedbackTone;
  duration: number | null;
  styles?: ComponentStyles<"Toast">;
  style?: StyleProp<ViewStyle>;
};

/** Oldest first. Toasts past the visible cap wait their turn. */
export type ToastState = readonly Toast[];

export type ToastAction =
  | { type: "enqueue"; toast: Toast }
  | { type: "dismiss"; id: string }
  | { type: "clear" };

export const maxVisibleToasts = 3;
export const defaultToastDuration = 5000;

export const createToast = (id: string, input: ToastInput): Toast => ({
  id,
  title: input.title,
  description: input.description,
  tone: input.tone ?? "info",
  duration:
    input.duration === undefined ? defaultToastDuration : input.duration,
  ...(input.styles && { styles: input.styles }),
  ...(input.style ? { style: input.style } : {}),
});

export const toastReducer = (
  state: ToastState,
  action: ToastAction,
): ToastState => {
  switch (action.type) {
    case "enqueue":
      return state.some(({ id }) => id === action.toast.id)
        ? state
        : [...state, action.toast];
    case "dismiss":
      return state.filter(({ id }) => id !== action.id);
    case "clear":
      return [];
  }
};

export const getVisibleToasts = (
  state: ToastState,
  max = maxVisibleToasts,
): ToastState => state.slice(0, max);
