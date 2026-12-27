"use client";
import { Animated, Pressable, } from "react-native";
/** A button that can move by itself, such as shrink a little while pressed. */
export const AnimatedPressable = Animated.createAnimatedComponent(Pressable);
