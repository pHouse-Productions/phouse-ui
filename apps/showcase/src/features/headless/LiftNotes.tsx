import {
  createThemedStyles,
  Text,
  useDisclosure,
  useFocusRing,
  useInteraction,
} from "@phouse/ui";
import Minus from "lucide-react-native/icons/minus";
import Plus from "lucide-react-native/icons/plus";
import { Pressable, View } from "react-native";

const notes = [
  "Wind stays under 25 mph until 11:30 AM.",
  "The north gate closes for the crane at 6:45 AM.",
  "Two spotters are confirmed for the pad.",
];

/** A fold-out ticket. `useDisclosure` owns the state, Escape and ARIA. */
export const LiftNotes = () => {
  const styles = useStyles();
  const panel = useDisclosure();
  const { hovered, focusVisible, interactionProps } = useInteraction();
  const focusRing = useFocusRing(focusVisible, 3);
  const Icon = panel.isOpen ? Minus : Plus;
  return (
    <View style={styles.ticket}>
      <Pressable
        {...interactionProps}
        {...panel.getTriggerProps()}
        role="button"
        aria-label="Lift notes"
        testID="notes-trigger"
        style={[styles.stub, hovered && styles.stubHovered, focusRing]}
      >
        <View style={styles.stubText}>
          <Text variant="mono" style={styles.stubCode}>
            LIFT 07
          </Text>
          <Text variant="title" style={styles.ink}>
            Rooftop unit, 8,400 lb
          </Text>
        </View>
        <View style={styles.knob}>
          <Icon size={20} color={paper.sheet} strokeWidth={2.5} />
        </View>
      </Pressable>
      {panel.isOpen && (
        <View
          {...panel.getOverlayProps({ "aria-label": "Lift notes" })}
          testID="notes-panel"
          style={styles.notes}
        >
          {notes.map((note, index) => (
            <View key={note} style={styles.note}>
              <Text variant="mono" style={styles.stubCode}>
                {String(index + 1).padStart(2, "0")}
              </Text>
              <Text style={[styles.ink, styles.noteText]}>{note}</Text>
            </View>
          ))}
        </View>
      )}
    </View>
  );
};

const paper = {
  sheet: "#FFF6D6",
  fold: "#FBE7A1",
  ink: "#3A2A05",
  stamp: "#8A3B12",
} as const;

const useStyles = createThemedStyles(({ spacing }) => ({
  ticket: {
    backgroundColor: paper.sheet,
    borderLeftColor: paper.stamp,
    borderLeftWidth: 8,
    maxWidth: 520,
    width: "100%",
  },
  stub: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.lg,
    padding: spacing.lg,
  },
  stubHovered: { backgroundColor: paper.fold },
  stubText: { flex: 1, gap: spacing.xxs },
  stubCode: { color: paper.stamp, fontWeight: "700" },
  ink: { color: paper.ink },
  knob: {
    alignItems: "center",
    backgroundColor: paper.stamp,
    borderRadius: 22,
    height: 44,
    justifyContent: "center",
    width: 44,
  },
  notes: {
    borderTopColor: paper.stamp,
    borderTopWidth: 2,
    borderStyle: "dashed",
    gap: spacing.md,
    padding: spacing.lg,
  },
  note: { flexDirection: "row", gap: spacing.md },
  noteText: { flex: 1 },
}));
