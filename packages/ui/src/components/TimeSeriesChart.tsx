import { useRef, useState, type ReactNode } from "react";
import {
  View,
  type AccessibilityActionEvent,
  type GestureResponderEvent,
  type ViewInstance,
} from "react-native";
import Svg, { Circle, Line, Path, Rect } from "react-native-svg";
import { useDomEvent } from "../platform/useDomEvent";
import { useFocusRing, useInteraction } from "../platform/useInteraction";
import { toElement, webProps, type WebKeyEvent } from "../platform/web";
import { useSlots, type SlotProps, type SlotResolver } from "../theme/slots";
import { createThemedStyles, useTheme } from "../theme/ThemeProvider";
import { getToneColors, type StatusTone } from "../tokens/theme";
import {
  createScale,
  createTimeFormat,
  drawBar,
  drawLine,
  findNearest,
  formatChartValue,
  getExtent,
  getValueTicks,
  placeTimeLabels,
  readPoints,
  type ChartSeries,
} from "./chartModel";
import { Skeleton } from "./Skeleton";
import { Text } from "./Text";

export type TimeSeriesChartProps = SlotProps<"TimeSeriesChart"> & {
  /** What the chart shows, such as "Response time per server". */
  "aria-label": string;
  /**
   * One line or set of bars each. Give them the same times, because the figures
   * above the plot are for one time.
   */
  series: readonly ChartSeries[];
  /** Bars suit totals per hour or day, and always start at zero. */
  variant?: "line" | "bar";
  /** Adds a light fill under lines. */
  area?: boolean;
  /** Of the plot and the times under it. The figures above come on top. */
  height?: number;
  /** The axis reaches at least this low and this high, such as 0 and 100. */
  min?: number;
  max?: number;
  /** Such as `(value) => `${value} ms``. */
  formatValue?: (value: number) => string;
  /** Short words under the axis, and complete ones beside the figures. */
  formatTime?: (time: number, place: "axis" | "readout") => string;
  /** Without points this shows a placeholder. Otherwise the old points fade. */
  loading?: boolean;
  /** Shown when there is nothing to draw. */
  empty?: ReactNode;
  testID?: string;
};

const defaultTones: readonly StatusTone[] = [
  "accent",
  "neutral",
  "warning",
  "success",
  "danger",
];
/** Some themes have tones that look alike, so lines also differ in dashes. */
const dashes = [undefined, "6 4", "2 4", "10 3 2 3", "14 5"] as const;
const maxBarWidth = 24;
const barGap = 2;

type DrawnSeries = {
  id: string;
  label: string;
  color: string;
  dash: string | undefined;
  points: ReturnType<typeof readPoints>;
};

/**
 * Lines or bars over time. Point at the plot, drag over it, or use the arrow keys to
 * read the figures of one time. They show above the plot, where no finger covers them.
 */
export const TimeSeriesChart = ({
  "aria-label": ariaLabel,
  series,
  variant = "line",
  area = false,
  height = 200,
  min,
  max,
  formatValue = formatChartValue,
  formatTime,
  loading = false,
  empty = "No data for this period",
  testID = "time-series-chart",
  styles: slotStyles,
  style,
}: TimeSeriesChartProps) => {
  const { colors } = useTheme();
  const styles = useStyles();
  const slot = useSlots("TimeSeriesChart", slotStyles);
  const [width, setWidth] = useState(0);
  const drawn = series.map(
    ({ id, label, points, tone, color }, index): DrawnSeries => ({
      id,
      label,
      color:
        color ??
        getToneColors(
          colors,
          tone ?? defaultTones[index % defaultTones.length] ?? "accent",
        ).solid,
      dash: variant === "line" ? dashes[index % dashes.length] : undefined,
      points: readPoints(points),
    }),
  );
  const extent = getExtent(
    drawn.flatMap(({ points }) => points.map(({ value }) => value)),
  );
  return (
    <View
      aria-busy={loading}
      testID={testID}
      onLayout={({ nativeEvent }) => setWidth(nativeEvent.layout.width)}
      style={slot(
        "root",
        [styles.root, loading && extent && styles.refreshing],
        style,
      )}
    >
      {extent ? (
        <Figure
          label={ariaLabel}
          series={drawn}
          ticks={getValueTicks(
            Math.min(
              extent.low,
              min ?? Infinity,
              variant === "bar" ? 0 : Infinity,
            ),
            Math.max(
              extent.high,
              max ?? -Infinity,
              variant === "bar" ? 0 : -Infinity,
            ),
          )}
          variant={variant}
          area={area}
          width={width}
          height={height}
          formatValue={formatValue}
          formatTime={formatTime}
          slot={slot}
          testID={testID}
        />
      ) : loading ? (
        <Skeleton height={height} aria-label={`Loading ${ariaLabel}`} />
      ) : (
        <View
          role="group"
          aria-label={ariaLabel}
          style={slot("empty", [styles.empty, { height }])}
        >
          {typeof empty === "string" ? (
            <Text variant="label" tone="muted" align="center">
              {empty}
            </Text>
          ) : (
            empty
          )}
        </View>
      )}
    </View>
  );
};

/** The figures of one time, and the plot that picks the time. */
const Figure = ({
  label,
  series,
  ticks,
  variant,
  area,
  width,
  height,
  formatValue,
  formatTime,
  slot,
  testID,
}: {
  label: string;
  series: readonly DrawnSeries[];
  ticks: readonly number[];
  variant: "line" | "bar";
  area: boolean;
  width: number;
  height: number;
  formatValue: (value: number) => string;
  formatTime: TimeSeriesChartProps["formatTime"];
  slot: SlotResolver<"TimeSeriesChart">;
  testID: string;
}) => {
  const { spacing, typeScale } = useTheme();
  const styles = useStyles();
  // Kept as a time, so it stays put when newer points arrive.
  const [activeTime, setActiveTime] = useState<number | null>(null);
  const times = [
    ...new Set(series.flatMap(({ points }) => points.map(({ time }) => time))),
  ].sort((a, b) => a - b);
  const activeIndex = activeTime === null ? -1 : times.indexOf(activeTime);
  const shownIndex = activeIndex < 0 ? times.length - 1 : activeIndex;
  const shownTime = times[shownIndex] ?? 0;
  const toWords = formatTime ?? createTimeFormat(times);

  const { fontSize, lineHeight } = typeScale.caption;
  /** Close enough to line up without measuring every word. */
  const getTextWidth = (words: readonly string[]) =>
    Math.ceil(Math.max(...words.map(({ length }) => length)) * fontSize * 0.62);
  const tickWords = ticks.map(formatValue);
  const plotLeft = getTextWidth(tickWords) + spacing.sm;
  const plotWidth = Math.max(0, width - plotLeft);
  // Half a line on top keeps the highest figure inside the box.
  const plotTop = lineHeight / 2;
  const plotHeight = Math.max(0, height - plotTop - lineHeight - spacing.xs);

  const first = times[0] ?? 0;
  const last = times.at(-1) ?? 0;
  /** The time one bar stands for. */
  const bucket = times.reduce(
    (gap, time, index) =>
      index === 0 ? gap : Math.min(gap, time - (times[index - 1] ?? 0)),
    Infinity,
  );
  const margin = variant === "bar" && bucket < Infinity ? bucket / 2 : 0;
  const domain = [first - margin, last + margin] as const;
  const toX = createScale(domain, [0, plotWidth]);
  const toTimeAt = createScale([0, plotWidth], domain);
  const toY = createScale([ticks[0] ?? 0, ticks.at(-1) ?? 0], [plotHeight, 0]);
  const slotWidth =
    bucket < Infinity ? toX(first + bucket) - toX(first) : plotWidth;
  const timeWidth =
    getTextWidth([toWords(first, "axis"), toWords(last, "axis")]) + spacing.sm;
  const timeLabels = placeTimeLabels(times, toX, plotWidth, timeWidth);

  const values = series.map(
    ({ points }) =>
      points.findLast(({ time }) => time === shownTime)?.value ?? null,
  );
  const valueWords = values.map((value) =>
    value === null ? "No data" : formatValue(value),
  );
  const summary = [
    toWords(shownTime, "readout"),
    ...series.map(({ label: name }, index) => `${name} ${valueWords[index]}`),
  ].join(", ");

  return (
    <>
      <View style={slot("header", styles.header)} testID={`${testID}-readout`}>
        <View style={styles.legend}>
          {series.map(({ id, label: name, color, dash }, index) => (
            <View key={id} style={styles.legendItem}>
              <Svg width={16} height={10}>
                {variant === "bar" ? (
                  <Rect x={3} width={10} height={10} rx={2} fill={color} />
                ) : (
                  <Line
                    x1={0}
                    x2={16}
                    y1={5}
                    y2={5}
                    stroke={color}
                    strokeWidth={2}
                    strokeDasharray={dash}
                  />
                )}
              </Svg>
              <Text
                variant="caption"
                tone="muted"
                numberOfLines={1}
                style={slot("seriesLabel", styles.seriesLabel)}
              >
                {name}
              </Text>
              <Text
                variant="label"
                tone={values[index] === null ? "subtle" : "default"}
                tabular
                style={slot("seriesValue")}
              >
                {valueWords[index]}
              </Text>
            </View>
          ))}
        </View>
        <Text variant="caption" tone="muted" tabular style={slot("time")}>
          {toWords(shownTime, "readout")}
        </Text>
      </View>
      <View style={{ height }}>
        {ticks.map((tick, index) => (
          <Text
            key={tick}
            aria-hidden
            variant="caption"
            tone="subtle"
            tabular
            align="right"
            numberOfLines={1}
            style={slot("axisLabel", [
              styles.axisLabel,
              { top: toY(tick), width: plotLeft - spacing.sm },
            ])}
          >
            {tickWords[index]}
          </Text>
        ))}
        {plotWidth > 0 && (
          <Plot
            label={label}
            summary={summary}
            index={shownIndex}
            count={times.length}
            onPick={(index) => setActiveTime(times[index] ?? null)}
            onPoint={(x) =>
              setActiveTime(times[findNearest(times, toTimeAt(x))] ?? null)
            }
            onLeave={() => setActiveTime(null)}
            slot={slot}
            testID={`${testID}-plot`}
            style={{
              height: plotHeight,
              left: plotLeft,
              top: plotTop,
              width: plotWidth,
            }}
          >
            <Marks
              series={series}
              ticks={ticks}
              variant={variant}
              area={area}
              width={plotWidth}
              height={plotHeight}
              slotWidth={slotWidth}
              toX={toX}
              toY={toY}
              active={activeIndex < 0 ? null : { x: toX(shownTime), values }}
            />
          </Plot>
        )}
        {plotWidth > 0 &&
          timeLabels.map(({ time, left, align }) => (
            <Text
              key={time}
              aria-hidden
              variant="caption"
              tone="subtle"
              tabular
              align={align}
              numberOfLines={1}
              style={slot("axisLabel", [
                styles.axisLabel,
                {
                  left: plotLeft + left,
                  top: height - lineHeight,
                  width: timeWidth,
                },
              ])}
            >
              {toWords(time, "axis")}
            </Text>
          ))}
      </View>
    </>
  );
};

/** Turns a pointer, a finger, arrow keys or a screen reader's swipe into a time. */
const Plot = ({
  label,
  summary,
  index,
  count,
  onPick,
  onPoint,
  onLeave,
  slot,
  style,
  testID,
  children,
}: {
  label: string;
  summary: string;
  index: number;
  count: number;
  onPick: (index: number) => void;
  onPoint: (x: number) => void;
  onLeave: () => void;
  slot: SlotResolver<"TimeSeriesChart">;
  style: { height: number; left: number; top: number; width: number };
  testID: string;
  children: ReactNode;
}) => {
  const styles = useStyles();
  const ref = useRef<ViewInstance>(null);
  const { focusVisible, interactionProps } = useInteraction();
  const focusRing = useFocusRing(focusVisible);
  const step = (by: number) =>
    onPick(Math.max(0, Math.min(count - 1, index + by)));
  useDomEvent(ref, "pointermove", ({ clientX }) => {
    const box = toElement(ref.current)?.getBoundingClientRect();
    if (box) onPoint(clientX - box.left);
  });
  // A lifted finger leaves too, and its figures should stay to be read.
  useDomEvent(ref, "pointerleave", ({ pointerType }) => {
    if (pointerType !== "touch") onLeave();
  });
  const onTouch = ({ nativeEvent }: GestureResponderEvent) =>
    onPoint(nativeEvent.locationX);
  return (
    <View
      ref={ref}
      {...webProps({
        onKeyDown: (event: WebKeyEvent) => {
          const moves: Record<string, () => void> = {
            ArrowLeft: () => step(-1),
            ArrowDown: () => step(-1),
            ArrowRight: () => step(1),
            ArrowUp: () => step(1),
            Home: () => onPick(0),
            End: () => onPick(count - 1),
          };
          const move = moves[event.key];
          if (!move) return;
          event.preventDefault();
          move();
        },
      })}
      accessible
      tabIndex={0}
      role="slider"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={count - 1}
      aria-valuenow={index}
      aria-valuetext={summary}
      accessibilityActions={[{ name: "increment" }, { name: "decrement" }]}
      onAccessibilityAction={({ nativeEvent }: AccessibilityActionEvent) =>
        step(nativeEvent.actionName === "increment" ? 1 : -1)
      }
      onFocus={interactionProps.onFocus}
      onBlur={interactionProps.onBlur}
      onStartShouldSetResponder={() => true}
      onResponderGrant={onTouch}
      onResponderMove={onTouch}
      testID={testID}
      style={slot("plot", [styles.plot, focusRing], style)}
    >
      {children}
    </View>
  );
};

const Marks = ({
  series,
  ticks,
  variant,
  area,
  width,
  height,
  slotWidth,
  toX,
  toY,
  active,
}: {
  series: readonly DrawnSeries[];
  ticks: readonly number[];
  variant: "line" | "bar";
  area: boolean;
  width: number;
  height: number;
  slotWidth: number;
  toX: (time: number) => number;
  toY: (value: number) => number;
  active: { x: number; values: readonly (number | null)[] } | null;
}) => {
  const { colors } = useTheme();
  const isBar = variant === "bar";
  const base = isBar ? toY(0) : height;
  const barWidth = Math.max(
    1,
    Math.min(maxBarWidth, (slotWidth * 0.75) / series.length - barGap),
  );
  const groupWidth = series.length * (barWidth + barGap) - barGap;
  return (
    <Svg width={width} height={height} style={{ overflow: "visible" }}>
      {isBar && active && (
        <Rect
          x={active.x - slotWidth / 2}
          width={slotWidth}
          height={height}
          fill={colors.surfaceHover}
        />
      )}
      {ticks.map((tick) => (
        <Line
          key={tick}
          x1={0}
          x2={width}
          y1={toY(tick)}
          y2={toY(tick)}
          stroke={isBar && tick === 0 ? colors.borderStrong : colors.border}
          strokeWidth={1}
        />
      ))}
      {!isBar && active && (
        <Line
          x1={active.x}
          x2={active.x}
          y1={0}
          y2={height}
          stroke={colors.borderStrong}
          strokeWidth={1}
        />
      )}
      {series.map(({ id, color, dash, points }, index) => {
        if (isBar)
          return (
            <Path
              key={id}
              fill={color}
              d={points
                .map(({ time, value }) =>
                  value === null
                    ? ""
                    : drawBar(
                        toX(time) -
                          groupWidth / 2 +
                          index * (barWidth + barGap),
                        barWidth,
                        base,
                        toY(value),
                      ),
                )
                .join("")}
            />
          );
        const drawing = drawLine(
          points.map(({ time, value }) => ({
            x: toX(time),
            y: value === null ? null : toY(value),
          })),
          base,
        );
        return [
          area && drawing.area !== "" && (
            <Path
              key={`${id}-area`}
              d={drawing.area}
              fill={color}
              fillOpacity={0.1}
            />
          ),
          drawing.line !== "" && (
            <Path
              key={id}
              d={drawing.line}
              fill="none"
              stroke={color}
              strokeWidth={2}
              strokeDasharray={dash}
              strokeLinecap={dash ? "butt" : "round"}
              strokeLinejoin="round"
            />
          ),
          ...drawing.dots.map(({ x, y }) => (
            <Circle key={`${id}-${x}`} cx={x} cy={y} r={2.5} fill={color} />
          )),
        ];
      })}
      {!isBar &&
        active?.values.map(
          (value, index) =>
            value !== null && (
              <Circle
                key={series[index]?.id}
                cx={active.x}
                cy={toY(value)}
                r={5}
                fill={series[index]?.color}
                stroke={colors.surface}
                strokeWidth={2}
              />
            ),
        )}
    </Svg>
  );
};

const useStyles = createThemedStyles(({ borders, colors, radii, spacing }) => ({
  root: { alignSelf: "stretch", gap: spacing.md },
  refreshing: { opacity: 0.5 },
  header: {
    alignItems: "baseline",
    columnGap: spacing.lg,
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    rowGap: spacing.xs,
  },
  legend: {
    columnGap: spacing.lg,
    flexDirection: "row",
    flexShrink: 1,
    flexWrap: "wrap",
    rowGap: spacing.xs,
  },
  legendItem: { alignItems: "center", flexDirection: "row", gap: 6 },
  seriesLabel: { flexShrink: 1 },
  axisLabel: { position: "absolute" },
  // The marks inside must not become the target, or positions count from them.
  plot: {
    borderRadius: radii.sm,
    pointerEvents: "box-only",
    position: "absolute",
  },
  empty: {
    alignItems: "center",
    borderColor: colors.border,
    borderRadius: radii.md,
    borderStyle: "dashed",
    borderWidth: borders.width,
    justifyContent: "center",
    padding: spacing.lg,
  },
}));
