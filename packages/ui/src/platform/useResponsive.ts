import { useWindowDimensions } from "react-native";
import {
  breakpoints,
  resolveBreakpoint,
  type Breakpoint,
} from "../tokens/scales";
import { isWeb } from "./web";

export const useResponsive = () => {
  const { width, height } = useWindowDimensions();
  const isWide = width >= breakpoints.wide;
  return {
    width,
    height,
    /** Desktop overlays and tables. */
    isWide,
    /** Persistent sidebar navigation. */
    isDesktop: width >= breakpoints.desktop,
    /** Phones and tablets keep 44px targets. */
    touch: !isWeb || !isWide,
  };
};

/** The window's size class, for layouts that change at more than one width. */
export const useBreakpoint = (): {
  width: number;
  breakpoint: Breakpoint;
  /** Phones, below 768px. */
  isCompact: boolean;
  /** Room for a sidebar, from 960px. */
  isDesktop: boolean;
} => {
  const { width, isWide, isDesktop } = useResponsive();
  return {
    width,
    breakpoint: resolveBreakpoint(width),
    isCompact: !isWide,
    isDesktop,
  };
};
