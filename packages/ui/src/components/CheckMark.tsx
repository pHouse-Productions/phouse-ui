import Check from "lucide-react-native/icons/check";
import Minus from "lucide-react-native/icons/minus";
import { useState } from "react";
import type { StyleProp } from "react-native";
import type { IconStyle } from "../tokens/componentSlots";
import { Presence } from "./Presence";
import { SlotIcon } from "./SlotIcon";

const popFrom = { opacity: 0, scale: 0.4 };

/** The tick in a box, or a dash for "some of them". It pops in and out. */
export const CheckMark = ({
  checked,
  color,
  size = 14,
  style,
}: {
  checked: boolean | "mixed";
  color: string;
  size?: number;
  style?: StyleProp<IconStyle>;
}) => {
  // Keeps its shape while it leaves.
  const [shape, setShape] = useState(checked);
  if (checked !== false && checked !== shape) setShape(checked);
  return (
    <Presence
      visible={checked !== false}
      animateOnMount={false}
      from={popFrom}
      spring
    >
      <SlotIcon
        icon={shape === "mixed" ? Minus : Check}
        size={size}
        color={color}
        strokeWidth={3}
        style={style}
      />
    </Presence>
  );
};
