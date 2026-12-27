import {
  Badge,
  Button,
  Card,
  CardContent,
  CardFooter,
  createThemedStyles,
  Input,
  SegmentedControl,
  Select,
  Text,
  useFocusRing,
  useInteraction,
  useResponsive,
  useTheme,
  useToast,
} from "@phouse/ui";
import Check from "lucide-react-native/icons/check";
import Copy from "lucide-react-native/icons/copy";
import RotateCcw from "lucide-react-native/icons/rotate-ccw";
import { Platform, Pressable, ScrollView, View } from "react-native";
import { presetOptions } from "../../components/presetOptions";
import {
  accentSwatches,
  editAccent,
  getAccentError,
  getThemeSnippet,
  noCustomization,
  type AccentColor,
} from "./customTheme";
import { skins, type BorderWeight, type RadiusFeel } from "./skins";
import { useThemeBuilder } from "./ThemeBuilderContext";

const radiusOptions: { value: RadiusFeel; label: string }[] = [
  { value: "sharp", label: "Sharp" },
  { value: "standard", label: "Standard" },
  { value: "soft", label: "Soft" },
];

const densityOptions = [
  { value: "dense", label: "Dense" },
  { value: "compact", label: "Compact" },
  { value: "regular", label: "Regular" },
  { value: "spacious", label: "Spacious" },
] as const;

const borderOptions: { value: BorderWeight; label: string }[] = [
  { value: "hairline", label: "Hairline" },
  { value: "medium", label: "Medium" },
  { value: "bold", label: "Bold" },
];

export const ThemeBuilderCard = () => {
  const styles = useStyles();
  const toast = useToast();
  const { isWide } = useResponsive();
  const { colors, presetName } = useTheme();
  const { basePreset, setBasePreset, customization, setCustomization } =
    useThemeBuilder();
  const { accent } = colors;
  const { skin } = customization;
  const snippet = getThemeSnippet(basePreset, customization);

  const copySnippet = async () => {
    try {
      await navigator.clipboard.writeText(snippet);
      toast.show({ tone: "success", title: "Code copied" });
    } catch {
      toast.show({
        tone: "warning",
        title: "Could not copy",
        description: "Select the code and copy it instead.",
      });
    }
  };

  return (
    <Card padding="lg">
      <CardContent style={styles.content}>
        <View style={isWide ? styles.fieldsWide : styles.fields}>
          <View style={isWide && styles.fieldWide}>
            <Select
              label="Base preset"
              options={presetOptions}
              value={skin ? null : basePreset}
              placeholder={skin ? `Set by ${skins[skin].label}` : undefined}
              onValueChange={(next) => {
                setBasePreset(next);
                // A skin brings its own base, so a new base leaves the skin.
                if (skin) setCustomization(noCustomization);
              }}
              testID="builder-base"
            />
          </View>
          <View style={isWide && styles.fieldWide}>
            <Input
              label="Accent color"
              value={customization.accentText ?? accent}
              onChangeText={(text) =>
                setCustomization(editAccent(customization, text))
              }
              error={getAccentError(customization)}
              leftSlot={
                <View style={[styles.chip, { backgroundColor: accent }]} />
              }
              autoCapitalize="characters"
              autoCorrect={false}
              maxLength={9}
              testID="builder-accent"
            />
          </View>
        </View>

        <View
          role="radiogroup"
          aria-label="Accent swatches"
          style={styles.swatches}
        >
          {accentSwatches.map(({ name, color }) => (
            <AccentSwatch
              key={color}
              name={name}
              color={color}
              selected={color === accent}
              onPress={() =>
                setCustomization({
                  ...customization,
                  accent: color,
                  accentText: null,
                })
              }
            />
          ))}
        </View>

        <View style={isWide ? styles.choicesWide : styles.fields}>
          <View style={styles.field}>
            <Text variant="label">Corners</Text>
            <SegmentedControl
              aria-label="Corners"
              options={radiusOptions}
              value={customization.radius}
              onValueChange={(radius) =>
                setCustomization({ ...customization, radius })
              }
            />
          </View>
          <View style={styles.field}>
            <Text variant="label">Density</Text>
            <SegmentedControl
              aria-label="Density"
              options={densityOptions}
              value={customization.density}
              onValueChange={(density) =>
                setCustomization({ ...customization, density })
              }
            />
          </View>
          <View style={styles.field}>
            <Text variant="label">Border weight</Text>
            <SegmentedControl
              aria-label="Border weight"
              options={borderOptions}
              value={customization.borderWeight}
              onValueChange={(borderWeight) =>
                setCustomization({ ...customization, borderWeight })
              }
            />
          </View>
        </View>

        <View style={styles.field}>
          <Text variant="label">Sample</Text>
          <View style={styles.sample}>
            <Button size="sm" testID="builder-sample">
              Approve request
            </Button>
            <Button size="sm" variant="outline">
              Ask a question
            </Button>
            <Badge tone="accent">Assigned to you</Badge>
          </View>
        </View>

        <View style={styles.field}>
          <Text variant="label">Use it in your app</Text>
          <ScrollView style={styles.code} contentContainerStyle={styles.source}>
            <Text variant="mono" selectable testID="builder-snippet">
              {snippet}
            </Text>
          </ScrollView>
        </View>
      </CardContent>
      <CardFooter>
        {Platform.OS === "web" && (
          <Button
            variant="ghost"
            leftIcon={Copy}
            onPress={() => void copySnippet()}
          >
            Copy code
          </Button>
        )}
        <Button
          variant="outline"
          leftIcon={RotateCcw}
          disabled={presetName !== null && customization.accentText === null}
          onPress={() => setCustomization(noCustomization)}
          testID="builder-reset"
        >
          Reset to preset
        </Button>
      </CardFooter>
    </Card>
  );
};

const AccentSwatch = ({
  name,
  color,
  selected,
  onPress,
}: {
  name: string;
  color: AccentColor;
  selected: boolean;
  onPress: () => void;
}) => {
  const styles = useStyles();
  const { colors } = useTheme();
  const { touch } = useResponsive();
  const { focusVisible, interactionProps } = useInteraction();
  const focusRing = useFocusRing(focusVisible);
  const side = touch ? 44 : 32;
  return (
    <Pressable
      {...interactionProps}
      role="radio"
      aria-checked={selected}
      aria-label={name}
      onPress={onPress}
      testID={`accent-${name.toLowerCase()}`}
      style={[
        styles.swatch,
        { backgroundColor: color, height: side, width: side },
        focusRing,
      ]}
    >
      {/* The selected swatch is the active accent, so its label color fits. */}
      {selected && (
        <Check size={16} color={colors.onAccent} strokeWidth={2.5} />
      )}
    </Pressable>
  );
};

const useStyles = createThemedStyles(({ borders, colors, radii, spacing }) => ({
  content: { gap: spacing.xl },
  fields: { gap: spacing.lg },
  fieldsWide: { flexDirection: "row", gap: spacing.lg },
  fieldWide: { flex: 1, minWidth: 0 },
  field: { gap: spacing.sm },
  choicesWide: {
    columnGap: spacing.xl,
    flexDirection: "row",
    flexWrap: "wrap",
    rowGap: spacing.lg,
  },
  chip: {
    borderColor: colors.controlBorder,
    borderRadius: radii.sm,
    borderWidth: borders.width,
    height: 18,
    width: 18,
  },
  swatches: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  swatch: {
    alignItems: "center",
    borderColor: colors.controlBorder,
    borderRadius: radii.md,
    borderWidth: borders.width,
    justifyContent: "center",
  },
  sample: {
    alignItems: "center",
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.md,
  },
  code: {
    backgroundColor: colors.surfaceSubtle,
    borderRadius: radii.md,
    maxHeight: 280,
  },
  source: { padding: spacing.md },
}));
