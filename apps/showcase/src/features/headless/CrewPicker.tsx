import {
  createThemedStyles,
  getShadowStyle,
  Text,
  useFocusRing,
  useInteraction,
  useSelect,
  type SelectOption,
} from "@phouse/ui";
import ChevronDown from "lucide-react-native/icons/chevron-down";
import { Platform, Pressable, TextInput, View } from "react-native";

type Crew = "mechanical" | "electrical" | "plumbing" | "finishes" | "crane";
type CrewOption = SelectOption<Crew> & { code: string };

const crews: readonly CrewOption[] = [
  {
    value: "mechanical",
    label: "Mechanical A",
    description: "4 people, free now",
    code: "MA",
  },
  {
    value: "electrical",
    label: "Electrical B",
    description: "3 people, free at 1:00 PM",
    code: "EB",
  },
  {
    value: "plumbing",
    label: "Plumbing",
    description: "2 people, free now",
    code: "PL",
  },
  {
    value: "finishes",
    label: "Finishes",
    description: "On another site today",
    code: "FN",
    disabled: true,
  },
  {
    value: "crane",
    label: "Crane team",
    description: "5 people, free tomorrow",
    code: "CR",
  },
];

/** A dispatch board tile picker. `useSelect` runs it, and all of it is custom. */
export const CrewPicker = () => {
  const styles = useStyles();
  const select = useSelect({ options: crews, defaultValue: "mechanical" });
  const { hovered, focusVisible, interactionProps } = useInteraction();
  const focusRing = useFocusRing(focusVisible, 3);
  const { selectedOption } = select;
  return (
    <View style={styles.board}>
      <Pressable
        {...interactionProps}
        {...select.getTriggerProps()}
        aria-label={`Crew: ${selectedOption?.label ?? "none"}`}
        testID="crew-trigger"
        style={[styles.trigger, hovered && styles.triggerHovered, focusRing]}
      >
        <Text variant="mono" style={styles.code}>
          {selectedOption?.code ?? "--"}
        </Text>
        <View style={styles.triggerText}>
          <Text variant="section" style={styles.onDark}>
            {selectedOption?.label ?? "Pick a crew"}
          </Text>
          <Text variant="caption" style={styles.onDarkMuted}>
            {selectedOption?.description ?? "Nobody is assigned"}
          </Text>
        </View>
        <View style={select.isOpen && styles.flipped}>
          <ChevronDown size={20} color={styles.onDark.color} />
        </View>
      </Pressable>

      {select.isOpen && (
        <View style={styles.tray}>
          <TextInput
            {...select.getSearchProps()}
            aria-label="Search crews"
            placeholder="Type a crew or a time"
            placeholderTextColor={styles.onDarkMuted.color}
            testID="crew-search"
            style={styles.search}
          />
          <View
            {...select.getListProps()}
            aria-label="Crews"
            style={styles.tiles}
          >
            {select.options.map((crew, index) => (
              <Pressable
                key={crew.value}
                {...select.getOptionProps(index)}
                testID={`crew-${crew.value}`}
                style={[
                  styles.tile,
                  crew.value === select.value && styles.tileSelected,
                  index === select.highlightedIndex && styles.tileHighlighted,
                  crew.disabled && styles.tileDisabled,
                ]}
              >
                <Text variant="mono" style={styles.code}>
                  {crew.code}
                </Text>
                <Text variant="label" style={styles.onDark}>
                  {crew.label}
                </Text>
                <Text variant="caption" style={styles.onDarkMuted}>
                  {crew.description}
                </Text>
              </Pressable>
            ))}
          </View>
          {select.options.length === 0 && (
            <Text variant="label" style={styles.onDarkMuted}>
              No crew matches. Try another word.
            </Text>
          )}
        </View>
      )}
    </View>
  );
};

/** Its own palette on purpose: nothing here comes from a pHouse component. */
const night = {
  panel: "#10241F",
  tile: "#1B3A32",
  line: "#3C6B5D",
  lime: "#C9F26B",
  text: "#F2F7F4",
  muted: "#A9C4BA",
} as const;

const useStyles = createThemedStyles(({ shadows, spacing }) => ({
  board: {
    ...getShadowStyle(shadows.md),
    backgroundColor: night.panel,
    borderRadius: 20,
    maxWidth: 520,
    overflow: "hidden",
    width: "100%",
  },
  trigger: {
    alignItems: "center",
    borderRadius: 20,
    flexDirection: "row",
    gap: spacing.lg,
    minHeight: 76,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
  },
  triggerHovered: { backgroundColor: night.tile },
  triggerText: { flex: 1, gap: spacing.xxs },
  flipped: { transform: [{ rotate: "180deg" }] },
  code: { color: night.lime, fontSize: 20, fontWeight: "700", lineHeight: 26 },
  onDark: { color: night.text },
  onDarkMuted: { color: night.muted },
  tray: { gap: spacing.md, padding: spacing.lg, paddingTop: spacing.xs },
  search: {
    borderBottomColor: night.line,
    borderBottomWidth: 2,
    color: night.text,
    fontSize: 16,
    minHeight: 44,
    paddingHorizontal: spacing.sm,
    ...(Platform.OS === "web" && { outlineWidth: 0 }),
  },
  tiles: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  tile: {
    backgroundColor: night.tile,
    borderColor: night.tile,
    borderRadius: 14,
    borderWidth: 2,
    flexBasis: 140,
    flexGrow: 1,
    gap: spacing.xxs,
    padding: spacing.md,
  },
  tileSelected: { borderColor: night.line },
  tileHighlighted: { borderColor: night.lime },
  tileDisabled: { opacity: 0.55 },
}));
