import {
  Animated,
  Pressable,
  type PressableProps,
  type ViewInstance,
} from "react-native";

/** A button that can move by itself, such as shrink a little while pressed. */
export const AnimatedPressable: Animated.AnimatedComponent<
  PressableProps,
  ViewInstance
> = Animated.createAnimatedComponent(Pressable);
