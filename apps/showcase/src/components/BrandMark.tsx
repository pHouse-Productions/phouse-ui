import { useTheme } from "@phouse/ui";
import Svg, { Polygon } from "react-native-svg";
import mark from "../config/brandMark.json";

const toPoints = (points: number[][]) =>
  points.map((point) => point.join(",")).join(" ");

export const BrandMark = ({ size = 24 }: { size?: number }) => {
  const { colors } = useTheme();
  return (
    <Svg
      width={size}
      height={size}
      viewBox={`0 0 ${mark.viewBox} ${mark.viewBox}`}
      aria-hidden
    >
      <Polygon points={toPoints(mark.outline)} fill={colors.text} />
      <Polygon points={toPoints(mark.counter)} fill={colors.accent} />
    </Svg>
  );
};
