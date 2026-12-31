import { useId, type ReactNode } from "react";
import { View } from "react-native";
import { useResponsive } from "../platform/useResponsive";
import { useSlots, type SlotProps } from "../theme/slots";
import { createThemedStyles } from "../theme/ThemeProvider";
import { Button } from "./Button";
import { ActionRow } from "./overlayParts";
import { Text } from "./Text";

export type RecordSaveBarProps = SlotProps<"RecordSaveBar"> & {
  /** Draws nothing while false. */
  dirty: boolean;
  onSave: () => void;
  onDiscard: () => void;
  /** The save is running. */
  busy?: boolean;
  /** Turns both buttons off while something else is running. */
  disabled?: boolean;
  /** Why it cannot be saved yet. Turns Save off and shows this reason. */
  blocked?: string;
  /** Beside the buttons, such as a total. */
  summary?: ReactNode;
  /** Defaults to "Save changes". */
  saveLabel?: string;
  /** Defaults to "Discard". */
  discardLabel?: string;
  testID?: string;
};

/** Save and Discard, only while a record has unsaved edits. */
export const RecordSaveBar = ({
  dirty,
  onSave,
  onDiscard,
  busy = false,
  disabled = false,
  blocked,
  summary,
  saveLabel = "Save changes",
  discardLabel = "Discard",
  testID,
  styles: slotStyles,
  style,
}: RecordSaveBarProps) => {
  const styles = useStyles();
  const slot = useSlots("RecordSaveBar", slotStyles);
  const { isWide } = useResponsive();
  const blockedId = useId();
  if (!dirty) return null;
  return (
    <View
      role="group"
      aria-label="Unsaved changes"
      style={slot("root", [styles.root, isWide && styles.rootWide], style)}
      testID={testID}
    >
      {Boolean(summary || blocked) && (
        <View style={slot("summary", [isWide && styles.summaryWide])}>
          {typeof summary === "string" ? <Text>{summary}</Text> : summary}
          {Boolean(blocked) && (
            <Text
              id={blockedId}
              variant="caption"
              tone="muted"
              style={slot("blocked")}
            >
              {blocked}
            </Text>
          )}
        </View>
      )}
      <ActionRow style={slot("actions")}>
        <Button
          variant="outline"
          disabled={busy || disabled}
          onPress={() => onDiscard()}
          testID="record-discard"
        >
          {discardLabel}
        </Button>
        <Button
          loading={busy}
          disabled={Boolean(blocked) || disabled}
          aria-describedby={blocked ? blockedId : undefined}
          onPress={() => onSave()}
          testID="record-save"
        >
          {saveLabel}
        </Button>
      </ActionRow>
    </View>
  );
};

const useStyles = createThemedStyles(({ spacing }) => ({
  root: { gap: spacing.sm, width: "100%" },
  rootWide: {
    alignItems: "center",
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "flex-end",
  },
  summaryWide: { flexBasis: 200, flexGrow: 1, flexShrink: 1 },
}));
