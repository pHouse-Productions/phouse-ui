import CalendarDays from "lucide-react-native/icons/calendar-days";
import { ScrollView } from "react-native";
import { useDisclosure } from "../hooks/useDisclosure";
import { useResponsive } from "../platform/useResponsive";
import { isWeb, webProps } from "../platform/web";
import { useSlots, type SlotProps } from "../theme/slots";
import { useTheme } from "../theme/ThemeProvider";
import {
  addDays,
  clampDate,
  formatDateOnly,
  getToday,
  isDateOnly,
  isWithinBounds,
  type Weekday,
} from "../utils/dateOnly";
import { Button } from "./Button";
import { Calendar } from "./Calendar";
import { PickerField, type PickerFieldProps } from "./PickerField";

/** Room for a calendar in a popover. */
export const calendarPanelSize = { minWidth: 296, maxHeight: 344 };

export type DateFieldProps = SlotProps<"DateField"> &
  PickerFieldProps & {
    /** `YYYY-MM-DD`, with no time and no time zone. */
    value: string | null;
    onValueChange: (value: string | null) => void;
    min?: string;
    max?: string;
    /** Your server's date. Defaults to today on this device. */
    today?: string;
    weekStartsOn?: Weekday;
    /** Adds buttons for the day before and the day after. */
    stepper?: boolean;
  };

/** One calendar date. It works in Expo Go, because it needs no native module. */
export const DateField = ({
  value,
  onValueChange,
  min,
  max,
  today = getToday(),
  weekStartsOn,
  stepper = false,
  styles: slotStyles,
  style,
  ...field
}: DateFieldProps) => {
  const { placeholder = "Select a date", clearable, onClose } = field;
  const { spacing } = useTheme();
  const { isWide } = useResponsive();
  const slot = useSlots("DateField", slotStyles, "Select");
  const { isOpen, close, getTriggerProps } = useDisclosure({
    closeOnEscape: false, // The panel's own layer does this.
    onOpenChange: (open) => {
      if (!open) onClose?.();
    },
  });
  const bounds = { min, max };
  // Old records can hold text that is no date. Show it, and let people replace it.
  const date = value !== null && isDateOnly(value) ? value : null;
  const step = (days: number, label: string) => {
    const target = date === null ? today : addDays(date, days);
    return {
      label,
      disabled: !isWithinBounds(target, bounds),
      onPress: () => onValueChange(target),
    };
  };
  const choose = (next: string) => {
    onValueChange(next);
    close();
  };
  const calendar = (
    <>
      <Calendar
        value={date}
        onValueChange={choose}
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
        onPress={() => choose(clampDate(today, bounds))}
      >
        Today
      </Button>
    </>
  );
  return (
    <PickerField
      field={{ ...field, placeholder }}
      icon={CalendarDays}
      text={value === null || value === "" ? null : formatDateOnly(value)}
      isOpen={isOpen}
      onClose={close}
      triggerProps={{
        ...getTriggerProps(),
        ...webProps({ "aria-haspopup": "dialog" }),
      }}
      onClear={clearable && value ? () => onValueChange(null) : undefined}
      previous={stepper ? step(-1, "Previous day") : undefined}
      next={stepper ? step(1, "Next day") : undefined}
      slot={slot}
      style={style}
      panelSize={calendarPanelSize}
    >
      {isWide ? (
        <ScrollView contentContainerStyle={{ padding: spacing.sm }}>
          {calendar}
        </ScrollView>
      ) : (
        calendar
      )}
    </PickerField>
  );
};
