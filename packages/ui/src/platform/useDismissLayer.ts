import { useEffect, useEffectEvent } from "react";
import { BackHandler } from "react-native";
import { isWeb } from "./web";

type Layer = {
  /** Keeps Tab inside. Undefined for layers that leave focus alone. */
  onTab: ((event: KeyboardEvent) => void) | undefined;
};
const layers: Layer[] = [];

let stopWaiting: (() => void) | undefined;

/**
 * Hides the `keyup` of the Escape that just closed a layer. React Native Web's own
 * `Modal` closes on `keyup`, so one press would also close the modal under the layer.
 *
 * The layer is often gone before the key comes up, so this outlives it. It ends at that
 * `keyup`, at a new press, or when the page loses the keyboard and may never hear it.
 */
const swallowEscapeKeyUp = () => {
  stopWaiting?.();
  const stop = () => {
    document.removeEventListener("keyup", onKeyUp, true);
    window.removeEventListener("keydown", onNextKeyDown, true);
    window.removeEventListener("blur", stop);
    document.removeEventListener("visibilitychange", stop);
    stopWaiting = undefined;
  };
  const onKeyUp = (event: KeyboardEvent) => {
    if (event.key !== "Escape") return;
    stop();
    event.preventDefault();
    event.stopImmediatePropagation();
  };
  const onNextKeyDown = (event: KeyboardEvent) => {
    // A key held down repeats. It still has only one `keyup`.
    if (event.key === "Escape" && !event.repeat) stop();
  };
  document.addEventListener("keyup", onKeyUp, true);
  window.addEventListener("keydown", onNextKeyDown, true);
  window.addEventListener("blur", stop);
  document.addEventListener("visibilitychange", stop);
  stopWaiting = stop;
};

/** True while a dialog, menu or picker is open and wants the next back press. */
export const hasOpenLayer = (): boolean => layers.length > 0;

/**
 * The one place that handles Escape and the Android back button. Only the
 * newest open layer closes, so a picker inside a dialog closes first.
 */
export const useDismissLayer = (options: {
  active: boolean;
  onDismiss: () => void;
  onTab?: (event: KeyboardEvent) => void;
}) => {
  const { active } = options;
  const dismiss = useEffectEvent(options.onDismiss);
  const trapsTab = options.onTab !== undefined;
  const handleTab = useEffectEvent((event: KeyboardEvent) =>
    options.onTab?.(event),
  );

  useEffect(() => {
    if (!active) return;
    const layer: Layer = {
      onTab: trapsTab ? (event) => handleTab(event) : undefined,
    };
    layers.push(layer);
    const removeLayer = () => {
      layers.splice(layers.indexOf(layer), 1);
    };

    if (!isWeb) {
      const subscription = BackHandler.addEventListener(
        "hardwareBackPress",
        () => {
          if (layers.at(-1) !== layer) return false;
          dismiss();
          return true;
        },
      );
      return () => {
        subscription.remove();
        removeLayer();
      };
    }

    if (typeof document === "undefined") return removeLayer;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && layers.at(-1) === layer) {
        event.preventDefault();
        event.stopImmediatePropagation();
        swallowEscapeKeyUp();
        dismiss();
      } else if (
        event.key === "Tab" &&
        layers.findLast(({ onTab }) => onTab) === layer
      )
        layer.onTab?.(event);
    };
    document.addEventListener("keydown", onKeyDown, true);
    return () => {
      document.removeEventListener("keydown", onKeyDown, true);
      removeLayer();
    };
  }, [active, trapsTab]);
};
