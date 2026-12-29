import { useState } from "react";
import { View } from "react-native";
import Svg, { Circle, Line, Path } from "react-native-svg";
import { useSlots, type SlotProps } from "../theme/slots";
import { useTheme } from "../theme/ThemeProvider";
import { getToneColors, type StatusTone } from "../tokens/theme";
import {
  createScale,
  drawLine,
  formatChartValue,
  getExtent,
  isNumber,
} from "./chartModel";

export type SparklineProps = SlotProps<"Sparkline"> & {
  /** Evenly spaced, oldest first. Null leaves a gap. */
  values: readonly (number | null)[];
  tone?: StatusTone;
  /** Your own color, over `tone`. */
  color?: string;
  /** Adds a light fill under the line. */
  area?: boolean;
  /** Pixels, or "fill" for all the room there is. */
  width?: number | "fill";
  height?: number;
  /** The scale reaches at least this low and this high, such as 0 and 100. */
  min?: number;
  max?: number;
  /** Defaults to a summary, such as "Trend from 12 to 18, lowest 9, highest 20". */
  "aria-label"?: string;
  testID?: string;
};

// Keeps the stroke and a lone dot inside the box.
const inset = 3;

const describe = (values: readonly (number | null)[]): string => {
  const known = values.filter(isNumber);
  const extent = getExtent(known);
  const [first, last] = [known[0], known.at(-1)];
  if (!extent || first === undefined || last === undefined) return "No data";
  const [from, to, low, high] = [first, last, extent.low, extent.high].map(
    formatChartValue,
  );
  return `Trend from ${from} to ${to}, lowest ${low}, highest ${high}`;
};

/** A small line that shows a direction, for a table cell or beside a figure. */
export const Sparkline = ({
  values,
  tone = "accent",
  color,
  area = false,
  width = 96,
  height = 28,
  min,
  max,
  "aria-label": ariaLabel,
  testID,
  styles: slotStyles,
  style,
}: SparklineProps) => {
  const { colors } = useTheme();
  const slot = useSlots("Sparkline", slotStyles);
  const [measured, setMeasured] = useState(0);
  const boxWidth = width === "fill" ? measured : width;
  const ink = color ?? getToneColors(colors, tone).solid;
  const extent = getExtent(values);
  const range = extent && getExtent([extent.low, extent.high, min, max]);
  const toX = createScale([0, values.length - 1], [inset, boxWidth - inset]);
  const toY = createScale(
    [range?.low ?? 0, range?.high ?? 0],
    [height - inset, inset],
  );
  const {
    line,
    area: fill,
    dots,
  } = drawLine(
    values.map((value, index) => ({
      x: toX(index),
      y: isNumber(value) ? toY(value) : null,
    })),
    height,
  );
  return (
    <View
      accessible
      role="img"
      aria-label={ariaLabel ?? describe(values)}
      onLayout={
        width === "fill"
          ? ({ nativeEvent }) => setMeasured(nativeEvent.layout.width)
          : undefined
      }
      testID={testID}
      style={slot(
        "root",
        width === "fill" ? { alignSelf: "stretch", height } : { height, width },
        style,
      )}
    >
      {boxWidth > 0 && (
        <Svg width={boxWidth} height={height}>
          {!extent && (
            <Line
              x1={inset}
              x2={boxWidth - inset}
              y1={height / 2}
              y2={height / 2}
              stroke={colors.border}
              strokeWidth={1}
            />
          )}
          {area && fill !== "" && (
            <Path d={fill} fill={ink} fillOpacity={0.12} />
          )}
          {line !== "" && (
            <Path
              d={line}
              fill="none"
              stroke={ink}
              strokeWidth={1.5}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}
          {dots.map(({ x, y }) => (
            <Circle key={x} cx={x} cy={y} r={2} fill={ink} />
          ))}
        </Svg>
      )}
    </View>
  );
};
