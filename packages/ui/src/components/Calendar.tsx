import ChevronLeft from "lucide-react-native/icons/chevron-left";
import ChevronRight from "lucide-react-native/icons/chevron-right";
import ChevronsLeft from "lucide-react-native/icons/chevrons-left";
import ChevronsRight from "lucide-react-native/icons/chevrons-right";
import { useEffect, useRef, useState, type Ref } from "react";
import { Pressable, View, type ViewInstance } from "react-native";
import { useFocusRing, useInteraction } from "../platform/useInteraction";
import { useResponsive } from "../platform/useResponsive";
import { webProps, type WebKeyEvent } from "../platform/web";
import { useSlots, type SlotProps, type SlotResolver } from "../theme/slots";
import { createThemedStyles } from "../theme/ThemeProvider";
import {
  addDays,
  addMonths,
  clampDate,
  endOfMonth,
  formatDateOnly,
  getMonthGrid,
  getToday,
  isInDateRange,
  isWithinBounds,
  startOfMonth,
  startOfWeek,
  weekdayNames,
  type DateRangeValue,
  type Weekday,
} from "../utils/dateOnly";
import { IconButton } from "./IconButton";
import { Text } from "./Text";

export type CalendarProps = SlotProps<"Calendar"> & {
  /** The marked day as `YYYY-MM-DD`. */
  value: string | null;
  onValueChange: (date: string) => void;
  /** Shades these days. The two ends are marked like `value`. */
  range?: DateRangeValue;
  min?: string;
  max?: string;
  /** Your server's date. Defaults to today on this device. */
  today?: string;
  /** 0 is Sunday, the default. */
  weekStartsOn?: Weekday;
  /** Moves keyboard focus to the marked day on mount. */
  autoFocus?: boolean;
};

/**
 * One month of days. Arrow keys move a day or a week, Page Up and Page Down move
 * a month, and Home and End go to the ends of the week.
 */
export const Calendar = ({
  value,
  onValueChange,
  range,
  min,
  max,
  today = getToday(),
  weekStartsOn = 0,
  autoFocus = false,
  styles: slotStyles,
  style,
}: CalendarProps) => {
  const styles = useStyles();
  const slot = useSlots("Calendar", slotStyles);
  const bounds = { min, max };
  // The day the keyboard is on. It also decides which month shows.
  const [current, setCurrent] = useState(() =>
    clampDate(value ?? range?.start ?? range?.end ?? today, bounds),
  );
  // A new value from outside, such as a preset, brings its month into view.
  const [shownValue, setShownValue] = useState(value);
  if (value !== shownValue) {
    setShownValue(value);
    if (value !== null) setCurrent(value);
  }
  const days = useRef(new Map<string, ViewInstance>());
  const shouldFocus = useRef(autoFocus);
  useEffect(() => {
    if (!shouldFocus.current) return;
    shouldFocus.current = false;
    days.current.get(current)?.focus();
  }, [current]);

  const weeks = getMonthGrid(current, weekStartsOn);
  const month = current.slice(0, 7);
  const canShow = (date: string) =>
    (min === undefined || endOfMonth(date) >= min) &&
    (max === undefined || startOfMonth(date) <= max);
  const moveMonth = (months: number) =>
    setCurrent(clampDate(addMonths(current, months), bounds));

  const handleKey = (event: WebKeyEvent) => {
    const weekStart = startOfWeek(current, weekStartsOn);
    const target = {
      ArrowLeft: () => addDays(current, -1),
      ArrowRight: () => addDays(current, 1),
      ArrowUp: () => addDays(current, -7),
      ArrowDown: () => addDays(current, 7),
      PageUp: () => addMonths(current, event.shiftKey ? -12 : -1),
      PageDown: () => addMonths(current, event.shiftKey ? 12 : 1),
      Home: () => weekStart,
      End: () => addDays(weekStart, 6),
    }[event.key];
    if (!target) return;
    event.preventDefault();
    const next = clampDate(target(), bounds);
    if (next === current) return;
    shouldFocus.current = true;
    setCurrent(next);
  };

  return (
    <View style={slot("root", styles.root, style)} testID="calendar">
      <View style={slot("header", styles.header)}>
        <MonthButton
          icon={ChevronsLeft}
          label="Previous year"
          disabled={!canShow(addMonths(current, -12))}
          onPress={() => moveMonth(-12)}
        />
        <MonthButton
          icon={ChevronLeft}
          label="Previous month"
          disabled={!canShow(addMonths(current, -1))}
          onPress={() => moveMonth(-1)}
        />
        <Text
          variant="label"
          align="center"
          role="status"
          style={slot("title", styles.title)}
          testID="calendar-title"
        >
          {formatDateOnly(current, "month")}
        </Text>
        <MonthButton
          icon={ChevronRight}
          label="Next month"
          disabled={!canShow(addMonths(current, 1))}
          onPress={() => moveMonth(1)}
        />
        <MonthButton
          icon={ChevronsRight}
          label="Next year"
          disabled={!canShow(addMonths(current, 12))}
          onPress={() => moveMonth(12)}
        />
      </View>
      <View
        role="grid"
        aria-label={formatDateOnly(current, "month")}
        {...webProps({ onKeyDown: handleKey })}
      >
        <View role="row" style={styles.week}>
          {weeks[0]?.map((_, index) => {
            const name = weekdayNames[(index + weekStartsOn) % 7] ?? "";
            return (
              <View
                key={name}
                role="columnheader"
                aria-label={name}
                style={styles.cell}
              >
                <Text
                  variant="caption"
                  tone="subtle"
                  align="center"
                  style={slot("weekday", styles.weekday)}
                >
                  {name.slice(0, 2)}
                </Text>
              </View>
            );
          })}
        </View>
        {weeks.map((week) => (
          <View key={week[0]} role="row" style={styles.week}>
            {week.map((date) => {
              const isEnd = date === range?.start || date === range?.end;
              return (
                <Day
                  key={date}
                  ref={(node) => {
                    if (node) days.current.set(date, node);
                    else days.current.delete(date);
                  }}
                  date={date}
                  slot={slot}
                  selected={date === value || isEnd}
                  inRange={
                    range !== undefined &&
                    (range.start !== null || range.end !== null) &&
                    isInDateRange(date, range)
                  }
                  isToday={date === today}
                  outside={date.slice(0, 7) !== month}
                  disabled={!isWithinBounds(date, bounds)}
                  focusable={date === current}
                  onPress={() => {
                    setCurrent(date);
                    onValueChange(date);
                  }}
                />
              );
            })}
          </View>
        ))}
      </View>
    </View>
  );
};

const MonthButton = ({
  icon,
  label,
  disabled,
  onPress,
}: {
  icon: typeof ChevronLeft;
  label: string;
  disabled: boolean;
  onPress: () => void;
}) => (
  <IconButton
    icon={icon}
    size="sm"
    aria-label={label}
    disabled={disabled}
    onPress={onPress}
  />
);

const Day = ({
  date,
  slot,
  selected,
  inRange,
  isToday,
  outside,
  disabled,
  focusable,
  onPress,
  ref,
}: {
  date: string;
  slot: SlotResolver<"Calendar">;
  selected: boolean;
  inRange: boolean;
  isToday: boolean;
  outside: boolean;
  disabled: boolean;
  focusable: boolean;
  onPress: () => void;
  ref: Ref<ViewInstance>;
}) => {
  const styles = useStyles();
  const { touch } = useResponsive();
  const { hovered, focusVisible, interactionProps } = useInteraction();
  const focusRing = useFocusRing(focusVisible, -2);
  return (
    <View
      {...webProps({ role: "gridcell", "aria-selected": selected })}
      style={styles.cell}
    >
      <Pressable
        {...interactionProps}
        {...webProps({ "aria-current": isToday ? "date" : undefined })}
        ref={ref}
        role="button"
        aria-label={`${formatDateOnly(date, "long")}${isToday ? ", today" : ""}`}
        disabled={disabled}
        tabIndex={focusable ? 0 : -1}
        onPress={onPress}
        testID={`day-${date}`}
        style={slot(
          [
            "day",
            isToday && "dayToday",
            inRange && "dayInRange",
            selected && "daySelected",
          ],
          [
            styles.day,
            touch && styles.dayTouch,
            isToday && styles.dayToday,
            hovered && !disabled && styles.dayHovered,
            inRange && styles.dayInRange,
            selected && styles.daySelected,
            focusRing,
          ],
        )}
      >
        <Text
          variant="control"
          tabular
          tone={disabled || outside ? "subtle" : "default"}
          style={slot(
            ["dayLabel", selected && "dayLabelSelected"],
            [
              isToday && styles.dayLabelToday,
              inRange && styles.dayLabelInRange,
              selected && styles.dayLabelSelected,
              disabled && styles.dayLabelDisabled,
            ],
          )}
        >
          {Number(date.slice(8))}
        </Text>
      </Pressable>
    </View>
  );
};

const useStyles = createThemedStyles(({ borders, colors, radii, spacing }) => ({
  root: { alignSelf: "center", gap: spacing.xs, maxWidth: 336, width: "100%" },
  header: { alignItems: "center", flexDirection: "row" },
  title: { flex: 1, fontWeight: "600" },
  week: { flexDirection: "row" },
  cell: { flex: 1, minWidth: 0, padding: 1 },
  weekday: { paddingVertical: spacing.xs },
  day: {
    alignItems: "center",
    borderColor: "transparent",
    borderRadius: radii.md,
    borderWidth: borders.width,
    height: 32,
    justifyContent: "center",
  },
  dayTouch: { height: 42 },
  dayToday: { borderColor: colors.borderStrong },
  dayHovered: { backgroundColor: colors.surfaceHover },
  dayInRange: { backgroundColor: colors.accentSoft },
  daySelected: { backgroundColor: colors.accent, borderColor: colors.accent },
  dayLabelToday: { fontWeight: "700" },
  dayLabelInRange: { color: colors.accentText },
  dayLabelSelected: { color: colors.onAccent, fontWeight: "700" },
  dayLabelDisabled: { textDecorationLine: "line-through" },
}));
