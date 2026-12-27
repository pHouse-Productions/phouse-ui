import CalendarRange from "lucide-react-native/icons/calendar-range";
import Check from "lucide-react-native/icons/check";
import X from "lucide-react-native/icons/x";
import { useState } from "react";
import { Pressable, ScrollView, View } from "react-native";
import { useDisclosure } from "../hooks/useDisclosure";
import { useFocusRing, useInteraction } from "../platform/useInteraction";
import { useResponsive } from "../platform/useResponsive";
import { isWeb, webProps } from "../platform/web";
import {
  splitIconStyle,
  useSlots,
  type SlotProps,
  type SlotResolver,
} from "../theme/slots";
import { createThemedStyles, useTheme } from "../theme/ThemeProvider";
import { getDensityScale } from "../tokens/density";
import { getChipHeight, textSize } from "../tokens/scales";
import {
  addDays,
  anyDate,
  dateRangePresets,
  formatDateOnly,
  formatDateRange,
  getToday,
  isSameRange,
  isWithinBounds,
  shiftDateRange,
  type DateRangePreset,
  type DateRangeValue,
  type Weekday,
} from "../utils/dateOnly";
import { Button } from "./Button";
import { Calendar } from "./Calendar";
import { ChipPressable, useChipRowInset } from "./ChipPressable";
import { calendarPanelSize } from "./DateField";
import { IconButton } from "./IconButton";
import { PickerField, type PickerFieldProps } from "./PickerField";
import { ScrollRow } from "./ScrollRow";
import { Text } from "./Text";

type RangeOptions = {
  value: DateRangeValue;
  onValueChange: (value: DateRangeValue) => void;
  /** Quick ranges. Defaults to `dateRangePresets`. Pass `[]` for none. */
  presets?: readonly DateRangePreset[];
  min?: string;
  max?: string;
  /** Your server's date. Defaults to today on this device. */
  today?: string;
  weekStartsOn?: Weekday;
};

export type DateRangeFilterProps = SlotProps<"DateRangeFilter"> &
  Omit<PickerFieldProps, "required"> &
  RangeOptions & {
    /**
     * `range` picks two days, and either side can stay open. `day` picks one day,
     * as `start` and `end`. `anchor` picks a first day and leaves the end open,
     * for a schedule that starts there.
     */
    mode?: "range" | "day" | "anchor";
    /** Buttons that move to the range before and after. Defaults to true. */
    stepper?: boolean;
    /**
     * Days each of those buttons moves by, such as 7. Defaults to one day for `day` and
     * `anchor`, and for `range` to its own length or a whole month. With it, a range with
     * one open side can move too.
     */
    stepDays?: number;
  };

export const DateRangeFilter = ({
  mode = "range",
  value,
  onValueChange,
  presets = dateRangePresets,
  min,
  max,
  today = getToday(),
  weekStartsOn,
  stepper = true,
  stepDays,
  styles: slotStyles,
  style,
  ...field
}: DateRangeFilterProps) => {
  const { spacing } = useTheme();
  const { isWide } = useResponsive();
  const slot = useSlots("DateRangeFilter", slotStyles, "Select");
  const { isOpen, close, getTriggerProps } = useDisclosure({
    closeOnEscape: false, // The panel's own layer does this.
    onOpenChange: (open) => {
      if (!open) field.onClose?.();
    },
  });
  const isRange = mode === "range";
  const bounds = { min, max };
  const toValue = (date: string): DateRangeValue => ({
    start: date,
    end: mode === "day" ? date : null,
  });
  const days =
    stepDays === undefined ? undefined : Math.max(1, Math.round(stepDays));
  const shift = (direction: 1 | -1): DateRangeValue | null => {
    if (isRange) return shiftDateRange(value, direction, days);
    return toValue(
      value.start === null
        ? today
        : addDays(value.start, direction * (days ?? 1)),
    );
  };
  const step = (direction: 1 | -1) => {
    const target = shift(direction);
    const [edge, unit] = [
      direction === 1
        ? (target?.start ?? target?.end)
        : (target?.end ?? target?.start),
      days !== undefined && days > 1
        ? `${days} days`
        : isRange && days === undefined
          ? "range"
          : "day",
    ];
    return {
      label: `${direction === 1 ? "Next" : "Previous"} ${unit}`,
      disabled: edge == null || !isWithinBounds(edge, bounds),
      onPress: () => {
        if (target) onValueChange(target);
      },
    };
  };
  const isAny = isSameRange(value, anyDate);
  const placeholder =
    field.placeholder ?? (isRange ? "Any date" : "Pick a day");
  const chooseDay = (date: string) => {
    onValueChange(toValue(date));
    close();
  };

  const panel = isRange ? (
    <DateRangePanel
      value={value}
      onValueChange={onValueChange}
      presets={presets}
      min={min}
      max={max}
      today={today}
      weekStartsOn={weekStartsOn}
      slot={slot}
      beside={isWide}
    />
  ) : (
    <>
      <Calendar
        value={value.start}
        onValueChange={chooseDay}
        min={min}
        max={max}
        today={today}
        weekStartsOn={weekStartsOn}
        autoFocus={isWeb && isWide}
      />
      <Button
        variant="ghost"
        size="sm"
        fullWidth
        disabled={!isWithinBounds(today, bounds)}
        onPress={() => chooseDay(today)}
      >
        Today
      </Button>
    </>
  );
  return (
    <PickerField
      field={{ ...field, placeholder }}
      icon={CalendarRange}
      text={describeDateRange(
        value,
        isRange ? presets : [],
        today,
        weekStartsOn,
      )}
      isOpen={isOpen}
      onClose={close}
      triggerProps={{
        ...getTriggerProps(),
        ...webProps({ "aria-haspopup": "dialog" }),
      }}
      onClear={
        field.clearable && !isAny ? () => onValueChange(anyDate) : undefined
      }
      previous={stepper ? step(-1) : undefined}
      next={stepper ? step(1) : undefined}
      slot={slot}
      style={style}
      panelSize={
        isRange ? getRangePanelSize(presets.length > 0) : calendarPanelSize
      }
      footer={isRange ? <Button onPress={close}>Done</Button> : undefined}
    >
      {isWide ? (
        <ScrollView contentContainerStyle={{ padding: spacing.sm }}>
          {panel}
        </ScrollView>
      ) : (
        panel
      )}
    </PickerField>
  );
};

/** Room for the panel in a popover, with or without the preset column. */
export const getRangePanelSize = (hasPresets: boolean) => ({
  minWidth: hasPresets ? 468 : 312,
  maxHeight: 400,
});

/** A range in words: its preset's name, or its days. Null for any date. */
export const describeDateRange = (
  value: DateRangeValue,
  presets: readonly DateRangePreset[] = dateRangePresets,
  today = getToday(),
  weekStartsOn?: Weekday,
): string | null => {
  if (isSameRange(value, anyDate)) return null;
  const preset = presets.find(({ getRange }) =>
    isSameRange(getRange(today, weekStartsOn), value),
  );
  return preset?.label ?? formatDateRange(value);
};

type Bound = "start" | "end";

/** Presets, the two ends and a calendar. A `FilterBar` facet uses it too. */
export const DateRangePanel = ({
  value,
  onValueChange,
  presets = dateRangePresets,
  min,
  max,
  today = getToday(),
  weekStartsOn,
  slot,
  beside,
}: RangeOptions & {
  slot: SlotResolver<"DateRangeFilter">;
  /** Puts the presets in a column next to the calendar. */
  beside: boolean;
}) => {
  const styles = useStyles();
  const rowInset = useChipRowInset();
  const [bound, setBound] = useState<Bound>("start");
  // Two presets can mean the same days. The one a person tapped gets the mark.
  const [tapped, setTapped] = useState<string | null>(null);
  const matching = presets.filter(({ getRange }) =>
    isSameRange(getRange(today, weekStartsOn), value),
  );
  const active = matching.find(({ id }) => id === tapped) ?? matching[0];

  const chooseDay = (date: string) => {
    const { start, end } = value;
    if (bound === "start") {
      onValueChange({
        start: date,
        end: end !== null && end < date ? null : end,
      });
      setBound("end");
    } else if (start !== null && date < start) {
      // An end before the start means a new start.
      onValueChange({ start: date, end: null });
    } else {
      onValueChange({ start, end: date });
      setBound("start");
    }
  };

  const presetButtons = presets.map((preset) => (
    <Preset
      key={preset.id}
      label={preset.label}
      active={preset === active}
      slot={slot}
      beside={beside}
      onPress={() => {
        setTapped(preset.id);
        setBound("start");
        onValueChange(preset.getRange(today, weekStartsOn));
      }}
    />
  ));

  return (
    <View style={beside ? styles.beside : styles.stacked}>
      {presets.length > 0 &&
        (beside ? (
          <View
            role="group"
            aria-label="Quick ranges"
            style={slot("presets", [styles.presets, styles.presetsBeside])}
          >
            {presetButtons}
          </View>
        ) : (
          <ScrollRow
            style={[styles.presetsScroll, rowInset]}
            contentStyle={styles.presetsScrollContent}
          >
            <View
              role="group"
              aria-label="Quick ranges"
              style={slot("presets", styles.presetsLine)}
            >
              {presetButtons}
            </View>
          </ScrollRow>
        ))}
      <View style={styles.main}>
        <View style={styles.bounds}>
          {(["start", "end"] as const).map((name) => (
            <BoundBox
              key={name}
              name={name}
              date={value[name]}
              active={bound === name}
              slot={slot}
              onPress={() => setBound(name)}
              onClear={() => {
                setBound(name);
                onValueChange({ ...value, [name]: null });
              }}
            />
          ))}
        </View>
        <Calendar
          value={value[bound]}
          onValueChange={chooseDay}
          range={value}
          min={min}
          max={max}
          today={today}
          weekStartsOn={weekStartsOn}
        />
      </View>
    </View>
  );
};

const Preset = ({
  label,
  active,
  slot,
  beside,
  onPress,
}: {
  label: string;
  active: boolean;
  slot: SlotResolver<"DateRangeFilter">;
  beside: boolean;
  onPress: () => void;
}) => {
  const { colors, density } = useTheme();
  const styles = useStyles();
  const { touch } = useResponsive();
  const { row } = getDensityScale(density);
  const { hovered, focusVisible, interactionProps } = useInteraction();
  const focusRing = useFocusRing(focusVisible, -2);
  const ink = active ? colors.accentText : colors.text;
  const labelStyle = slot(
    ["presetLabel", active && "presetLabelActive"],
    [styles.presetLabel, active && styles.presetLabelActive, { color: ink }],
  );
  const pressProps = {
    ...interactionProps,
    ...webProps({ "aria-pressed": active }),
    role: "button",
    "aria-label": label,
    onPress,
  } as const;
  const style = slot(
    ["preset", active && "presetActive"],
    [
      styles.preset,
      beside
        ? { minHeight: touch ? row.touch : row.pointer }
        : [styles.presetChip, { height: getChipHeight(touch, density) }],
      hovered && styles.presetHovered,
      active && styles.presetActive,
      active && !beside && styles.presetChipActive,
      focusRing,
    ],
  );
  const content = (
    <>
      <Text numberOfLines={1} style={labelStyle}>
        {label}
      </Text>
      {active && (
        <Check
          size={14}
          color={splitIconStyle(labelStyle, ink).color}
          strokeWidth={2.5}
        />
      )}
    </>
  );
  return beside ? (
    <Pressable {...pressProps} style={style}>
      {content}
    </Pressable>
  ) : (
    <ChipPressable {...pressProps} style={style}>
      {content}
    </ChipPressable>
  );
};

const boundNames = {
  start: { label: "From", clear: "Clear the first day" },
  end: { label: "To", clear: "Clear the last day" },
} as const;

const BoundBox = ({
  name,
  date,
  active,
  slot,
  onPress,
  onClear,
}: {
  name: Bound;
  date: string | null;
  active: boolean;
  slot: SlotResolver<"DateRangeFilter">;
  onPress: () => void;
  onClear: () => void;
}) => {
  const styles = useStyles();
  const { focusVisible, interactionProps } = useInteraction();
  const focusRing = useFocusRing(focusVisible);
  const { label, clear } = boundNames[name];
  const text = date === null ? "Any" : formatDateOnly(date);
  return (
    <View
      style={slot(
        ["bound", active && "boundActive"],
        [styles.bound, active && styles.boundActive, focusRing],
      )}
    >
      <Pressable
        {...interactionProps}
        {...webProps({ "aria-pressed": active })}
        role="button"
        aria-label={`${label}: ${text}`}
        onPress={onPress}
        style={styles.boundPress}
      >
        <Text variant="caption" tone="subtle" style={slot("boundLabel")}>
          {label}
        </Text>
        <Text
          variant="label"
          tabular
          numberOfLines={2}
          tone={date === null ? "subtle" : "default"}
          style={slot("boundValue")}
        >
          {text}
        </Text>
      </Pressable>
      {date !== null && (
        <IconButton icon={X} size="sm" aria-label={clear} onPress={onClear} />
      )}
    </View>
  );
};

const useStyles = createThemedStyles(
  ({ borders, colors, density, radii, spacing, typography }) => {
    const side = getDensityScale(density).space(spacing.xl);
    return {
      beside: { flexDirection: "row", gap: spacing.md },
      stacked: { gap: spacing.md },
      main: { flex: 1, gap: spacing.sm, minWidth: 0 },
      presets: { gap: spacing.xxs },
      presetsBeside: {
        borderRightColor: colors.border,
        borderRightWidth: borders.width,
        paddingRight: spacing.sm,
        width: 148,
      },
      presetsLine: { flexDirection: "row", gap: spacing.sm },
      // Runs to the edges of the sheet, so the line is cut off where it ends.
      presetsScroll: { marginHorizontal: -side },
      presetsScrollContent: { paddingHorizontal: side },
      preset: {
        alignItems: "center",
        borderColor: "transparent",
        borderRadius: radii.md,
        borderWidth: borders.width,
        flexDirection: "row",
        gap: spacing.xs,
        justifyContent: "space-between",
        paddingHorizontal: spacing.sm,
      },
      presetChip: {
        borderColor: colors.borderStrong,
        borderRadius: radii.full,
        paddingHorizontal: spacing.md,
      },
      presetChipActive: { borderColor: colors.accentText },
      presetHovered: { backgroundColor: colors.surfaceHover },
      presetActive: { backgroundColor: colors.accentSoft },
      presetLabel: { flexShrink: 1, ...textSize(typography.control) },
      presetLabelActive: { fontWeight: "600" },
      bounds: { flexDirection: "row", gap: spacing.sm },
      bound: {
        alignItems: "center",
        borderColor: colors.border,
        borderRadius: radii.md,
        borderWidth: borders.width,
        flex: 1,
        flexDirection: "row",
        minHeight: 48,
        minWidth: 0,
      },
      boundActive: { borderColor: colors.focusRing },
      boundPress: {
        flex: 1,
        minWidth: 0,
        outlineWidth: 0,
        paddingHorizontal: spacing.sm,
        paddingVertical: spacing.xs,
      },
    };
  },
);
