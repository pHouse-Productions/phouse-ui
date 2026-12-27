import { View, type StyleProp } from "react-native";
import { splitIconStyle } from "../theme/slots";
import type { IconStyle } from "../tokens/componentSlots";
import type { IconComponent } from "./icon";

/** An icon in a frame that takes slot styles, where `color` sets the icon. */
export const SlotIcon = ({
  icon: Icon,
  size,
  color,
  strokeWidth = 2,
  style,
}: {
  icon: IconComponent;
  size: number;
  /** Used unless the style names one. */
  color: string;
  strokeWidth?: number;
  style: StyleProp<IconStyle>;
}) => {
  const { frame, color: ink } = splitIconStyle(style, color);
  return (
    <View style={frame}>
      <Icon size={size} color={ink} strokeWidth={strokeWidth} />
    </View>
  );
};
