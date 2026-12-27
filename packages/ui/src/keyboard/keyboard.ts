import { useEffect, useEffectEvent, useState, type RefObject } from "react";
import {
  Dimensions,
  Keyboard,
  type KeyboardMetrics,
  type ScrollViewProps,
  type ViewInstance,
} from "react-native";
import { isIos, isWeb } from "../platform/web";

/**
 * Scroll behavior for anything that can hold a field. A tap on a button works
 * while the keyboard is up, and a drag pulls the keyboard down with it.
 */
export const keyboardScrollProps = {
  keyboardShouldPersistTaps: "handled",
  keyboardDismissMode: "interactive",
} as const satisfies ScrollViewProps;

/** Puts the phone keyboard away. Leaves focus alone in a browser. */
export const dismissKeyboard = () => {
  if (!isWeb) Keyboard.dismiss();
};

/** How far a box must rise, so its bottom edge sits on top of the keyboard. */
export const getKeyboardLift = (
  boxBottom: number,
  keyboard: Pick<KeyboardMetrics, "screenY" | "height">,
): number => {
  // iOS reports 0 for the position when it cross-fades the keyboard.
  const top =
    keyboard.screenY === 0 ? boxBottom - keyboard.height : keyboard.screenY;
  return Math.max(0, boxBottom - top);
};

/**
 * iOS also reports a frame change while the keyboard hides, with a frame below
 * the screen, and position 0 when it cross-fades. The show and hide events
 * handle those.
 */
const isFrameOnScreen = ({ screenY, height }: KeyboardMetrics): boolean =>
  height > 0 && screenY > 0 && screenY < Dimensions.get("window").height;

/**
 * Follows the keyboard. iOS announces a change before it moves, so layout can
 * run on the same curve. Android announces it afterwards.
 */
const useKeyboardEvents = (options: {
  onShow: (keyboard: KeyboardMetrics, animate: () => void) => void;
  onHide: () => void;
}) => {
  const show = useEffectEvent(options.onShow);
  const hide = useEffectEvent(options.onHide);
  useEffect(() => {
    if (isWeb) return;
    const current = Keyboard.metrics();
    if (current) show(current, () => {});
    const subscriptions = [
      Keyboard.addListener(
        isIos ? "keyboardWillShow" : "keyboardDidShow",
        (event) =>
          show(event.endCoordinates, () =>
            Keyboard.scheduleLayoutAnimation(event),
          ),
      ),
      Keyboard.addListener(
        isIos ? "keyboardWillHide" : "keyboardDidHide",
        (event) => {
          Keyboard.scheduleLayoutAnimation(event);
          hide();
        },
      ),
    ];
    // The keyboard can change height while open, such as for emoji.
    if (isIos)
      subscriptions.push(
        Keyboard.addListener("keyboardWillChangeFrame", (event) => {
          if (isFrameOnScreen(event.endCoordinates))
            show(event.endCoordinates, () =>
              Keyboard.scheduleLayoutAnimation(event),
            );
        }),
      );
    return () => subscriptions.forEach((item) => item.remove());
  }, []);
};

/** True while the phone keyboard is up. Always false in a browser. */
export const useKeyboardVisible = (): boolean => {
  const [isVisible, setVisible] = useState(false);
  useKeyboardEvents({
    onShow: () => setVisible(true),
    onHide: () => setVisible(false),
  });
  return isVisible;
};

/**
 * Tracks how much of a box the keyboard covers. The box keeps its bottom edge
 * in place and pads itself, so measuring it again gives the same answer.
 */
export const useKeyboardLift = (ref: RefObject<ViewInstance | null>) => {
  const [state, setState] = useState({ isVisible: false, lift: 0 });
  useKeyboardEvents({
    onShow: (keyboard, animate) =>
      ref.current?.measureInWindow((_x, y, _width, height) => {
        animate();
        setState({
          isVisible: true,
          lift: getKeyboardLift(y + height, keyboard),
        });
      }),
    onHide: () => setState({ isVisible: false, lift: 0 }),
  });
  return state;
};
