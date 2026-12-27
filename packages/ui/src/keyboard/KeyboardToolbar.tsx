import ChevronDown from "lucide-react-native/icons/chevron-down";
import ChevronUp from "lucide-react-native/icons/chevron-up";
import { InputAccessoryView, View } from "react-native";
import { Button } from "../components/Button";
import { IconButton } from "../components/IconButton";
import { isIos } from "../platform/web";
import { useSlots, type SlotProps } from "../theme/slots";
import { createThemedStyles } from "../theme/ThemeProvider";
import { dismissKeyboard } from "./keyboard";

export type KeyboardToolbarProps = SlotProps<"KeyboardToolbar"> & {
  /** Set the same value as `inputAccessoryViewID` on each field it serves. */
  id: string;
  /** Moves to the field above. Leave out both moves for a lone field. */
  onPrevious?: () => void;
  onNext?: () => void;
  canGoPrevious?: boolean;
  canGoNext?: boolean;
  /** Runs instead of closing the keyboard. */
  onDone?: () => void;
  doneLabel?: string;
};

/**
 * A bar on top of the iOS keyboard. Number pads have no return key and a
 * `TextArea` uses it for new lines, so this is their way out. Draws nothing on
 * Android and the web, where the system already offers one.
 */
export const KeyboardToolbar = (props: KeyboardToolbarProps) =>
  isIos ? (
    <InputAccessoryView nativeID={props.id}>
      <KeyboardToolbarBar {...props} />
    </InputAccessoryView>
  ) : null;

/** The bar itself, apart from its iOS host so tests can reach it. */
export const KeyboardToolbarBar = ({
  onPrevious,
  onNext,
  canGoPrevious = true,
  canGoNext = true,
  onDone = dismissKeyboard,
  doneLabel = "Done",
  styles: slotStyles,
  style,
}: KeyboardToolbarProps) => {
  const styles = useStyles();
  const slot = useSlots("KeyboardToolbar", slotStyles);
  return (
    <View
      role="toolbar"
      aria-label="Keyboard"
      style={slot("root", styles.bar, style)}
    >
      <View style={styles.moves}>
        {onPrevious && (
          <IconButton
            icon={ChevronUp}
            aria-label="Previous field"
            onPress={onPrevious}
            disabled={!canGoPrevious}
            style={slot("button")}
          />
        )}
        {onNext && (
          <IconButton
            icon={ChevronDown}
            aria-label="Next field"
            onPress={onNext}
            disabled={!canGoNext}
            style={slot("button")}
          />
        )}
      </View>
      <Button
        variant="ghost"
        onPress={onDone}
        style={slot("doneButton")}
        styles={{ label: slot("doneLabel", styles.doneLabel) }}
      >
        {doneLabel}
      </Button>
    </View>
  );
};

const useStyles = createThemedStyles(({ borders, colors, spacing }) => ({
  bar: {
    alignItems: "center",
    backgroundColor: colors.surfaceRaised,
    borderTopColor: colors.border,
    borderTopWidth: borders.width,
    flexDirection: "row",
    justifyContent: "space-between",
    minHeight: 44,
    paddingHorizontal: spacing.xs,
  },
  moves: { flexDirection: "row" },
  doneLabel: { color: colors.accentText },
}));
