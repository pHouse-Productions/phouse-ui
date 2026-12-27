import ChevronDown from "lucide-react-native/icons/chevron-down";
import type { ComponentProps } from "react";
import { Animated } from "react-native";
import { useToggleValue } from "../platform/useMotion";
import { SlotIcon } from "./SlotIcon";

/** An arrow that turns when what it belongs to opens. */
export const Chevron = ({
  open,
  turn = 180,
  icon = ChevronDown,
  ...props
}: Omit<ComponentProps<typeof SlotIcon>, "icon"> & {
  open: boolean;
  /** Degrees to turn. */
  turn?: number;
  icon?: ComponentProps<typeof SlotIcon>["icon"];
}) => {
  const value = useToggleValue(open, { duration: "normal" });
  const rotate = value.interpolate({
    inputRange: [0, 1],
    outputRange: ["0deg", `${turn}deg`],
  });
  return (
    <Animated.View style={{ transform: [{ rotate }] }}>
      <SlotIcon {...props} icon={icon} />
    </Animated.View>
  );
};
