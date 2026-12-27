import { createContext, useContext } from "react";

export type ReducedMotionSetting = Readonly<{
  /** Undefined follows the device. */
  reducedMotion: boolean | undefined;
  setReducedMotion: (reducedMotion: boolean | undefined) => void;
}>;

export const ReducedMotionContext = createContext<ReducedMotionSetting | null>(
  null,
);

export const useReducedMotionSetting = (): ReducedMotionSetting => {
  const setting = useContext(ReducedMotionContext);
  if (!setting) throw new Error("ReducedMotionContext is required.");
  return setting;
};
