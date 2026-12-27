import {
  Card,
  createThemedStyles,
  Text,
  themePresetNames,
  themePresets,
  useFocusRing,
  useInteraction,
  useResponsive,
  useTheme,
  type ColorToken,
  type TextVariant,
  type Theme,
  type ThemePresetName,
} from "@phouse/ui";
import Check from "lucide-react-native/icons/check";
import type { ReactNode } from "react";
import { Pressable, View } from "react-native";
import { DetailList } from "../components/DetailList";
import { Page, Section } from "../components/Page";
import { ThemeSwatch } from "../components/ThemeSwatch";
import { SkinGallery } from "../features/themeBuilder/SkinGallery";
import { ThemeBuilderCard } from "../features/themeBuilder/ThemeBuilderCard";

const colorGroups: { title: string; tokens: ColorToken[] }[] = [
  {
    title: "Surfaces",
    tokens: [
      "canvas",
      "surface",
      "surfaceRaised",
      "surfaceSubtle",
      "surfaceHover",
      "surfacePressed",
    ],
  },
  { title: "Lines", tokens: ["border", "borderStrong", "controlBorder"] },
  {
    title: "Ink",
    tokens: ["text", "textMuted", "textSubtle", "textInverse"],
  },
  {
    title: "Accent",
    tokens: [
      "accent",
      "accentHover",
      "accentPressed",
      "onAccent",
      "accentSoft",
      "accentText",
      "focusRing",
    ],
  },
  {
    title: "Status",
    tokens: [
      "success",
      "successText",
      "successSoft",
      "warning",
      "warningText",
      "warningSoft",
      "danger",
      "dangerHover",
      "dangerPressed",
      "onDanger",
      "dangerText",
      "dangerSoft",
    ],
  },
  { title: "Overlay", tokens: ["overlay"] },
];

const typeSamples: Record<TextVariant, string> = {
  display: "Site closeout report",
  title: "Harbor Point Tower",
  section: "Pending approvals",
  body: "The second lift window opens after the pad inspection clears.",
  control: "Ferry Lane Depot",
  label: "Approver email",
  caption: "Updated 12 minutes ago",
  mono: "PR-2061 / rev 3",
};

/** "Newsreader" from `Newsreader_600SemiBold`. */
const getFontName = ({ fonts }: Theme, face: "heading" | "sans") => {
  const font = fonts?.[face];
  const name = typeof font === "string" ? font : Object.values(font ?? {})[0];
  return name?.split("_")[0]?.replace(/([a-z])([A-Z])/g, "$1 $2");
};

const TokensAndThemes = () => {
  const styles = useStyles();
  const { theme, presetName, setPreset, radii, spacing, typeScale } =
    useTheme();
  return (
    <Page
      title="Tokens & themes"
      description="Components read these names, never raw values. Switch a theme and every screen follows."
    >
      <Section
        title="Theme presets"
        description="Five curated palettes. The choice is saved on this device."
      >
        <Card padding="none" style={styles.panel}>
          <View role="radiogroup" aria-label="Theme presets">
            {themePresetNames.map((name, index) => (
              <PresetRow
                key={name}
                name={name}
                first={index === 0}
                selected={name === presetName}
                onPress={() => setPreset(name)}
              />
            ))}
          </View>
        </Card>
      </Section>

      <Section
        stacked
        title="Visual worlds"
        description="Ten looks from the same components. Each tile is live and drawn in its own theme. Pick one to apply it everywhere."
      >
        <SkinGallery />
      </Section>

      <Section
        title="Custom theme builder"
        description="Start from a preset or a visual world and make it yours. The whole showcase follows as you edit. Custom values last until you reload."
      >
        <ThemeBuilderCard />
      </Section>

      <Section title="Active theme" description={theme.description}>
        <DetailList
          details={[
            { label: "Name", value: theme.name },
            {
              label: "Color scheme",
              value: theme.scheme === "dark" ? "Dark" : "Light",
            },
            {
              label: "Heading font",
              value:
                getFontName(theme, "heading") ??
                (theme.headingFont === "serif"
                  ? "System serif"
                  : (getFontName(theme, "sans") ?? "System")),
            },
            { label: "Accent", value: theme.colors.accent, tabular: true },
            { label: "Density", value: theme.density },
            {
              label: "Border widths",
              value: `${theme.borders.width} and ${theme.borders.strongWidth}`,
              tabular: true,
            },
            {
              label: "Component overrides",
              value: String(Object.keys(theme.components ?? {}).length),
              tabular: true,
            },
          ]}
        />
      </Section>

      <Section
        title="Color"
        description="Text tokens hold a contrast ratio of at least 4.5:1 on every surface."
      >
        <View style={styles.groups}>
          {colorGroups.map((group) => (
            <View key={group.title} style={styles.group}>
              <Text variant="label" tone="muted">
                {group.title}
              </Text>
              <View style={styles.swatches}>
                {group.tokens.map((token) => (
                  <ColorSwatch key={token} token={token} />
                ))}
              </View>
            </View>
          ))}
        </View>
      </Section>

      <Section
        title="Typography"
        description="Weight and size carry the hierarchy. Figures use tabular digits so columns line up."
      >
        <View>
          {(Object.keys(typeSamples) as TextVariant[]).map((variant) => (
            <TypeRow
              key={variant}
              name={variant}
              detail={`${typeScale[variant].fontSize}/${typeScale[variant].lineHeight} · ${typeScale[variant].fontWeight}`}
            >
              <Text variant={variant}>{typeSamples[variant]}</Text>
            </TypeRow>
          ))}
          <TypeRow name="tabular" detail="tabular-nums">
            <View>
              <Text tabular align="right">
                $118,400.00
              </Text>
              <Text tabular align="right">
                $9,111.75
              </Text>
            </View>
          </TypeRow>
        </View>
      </Section>

      <Section title="Spacing" description="Steps on a 4 and 8 pixel grid.">
        <View style={styles.scale}>
          {Object.entries(spacing).map(([name, value]) => (
            <View key={name} style={styles.spacingRow}>
              <Text variant="mono" style={styles.scaleName}>
                {name}
              </Text>
              <Text
                variant="label"
                tone="muted"
                tabular
                style={styles.scaleValue}
              >
                {value}
              </Text>
              <View style={[styles.spacingBar, { width: value }]} />
            </View>
          ))}
        </View>
      </Section>

      <Section
        title="Radius"
        description="Small corners for controls, larger for containers."
      >
        <View style={styles.radii}>
          {Object.entries(radii).map(([name, value]) => (
            <View key={name} style={styles.radiusItem}>
              <View style={[styles.radiusBox, { borderRadius: value }]} />
              <Text variant="mono">{name}</Text>
              <Text variant="caption" tone="subtle" tabular>
                {value}
              </Text>
            </View>
          ))}
        </View>
      </Section>
    </Page>
  );
};

const PresetRow = ({
  name,
  first,
  selected,
  onPress,
}: {
  name: ThemePresetName;
  first: boolean;
  selected: boolean;
  onPress: () => void;
}) => {
  const styles = useStyles();
  const { colors } = useTheme();
  const { hovered, focusVisible, interactionProps } = useInteraction();
  const focusRing = useFocusRing(focusVisible, -2);
  const preset = themePresets[name];
  return (
    <Pressable
      {...interactionProps}
      role="radio"
      aria-checked={selected}
      aria-label={preset.label}
      onPress={onPress}
      style={[
        styles.presetRow,
        !first && styles.presetDivider,
        hovered && styles.presetHovered,
        focusRing,
      ]}
    >
      <ThemeSwatch theme={preset} />
      <View style={styles.presetText}>
        <Text variant="label">{preset.label}</Text>
        <Text variant="caption" tone="subtle">
          {preset.description}
        </Text>
      </View>
      {selected && (
        <Check size={16} color={colors.accentText} strokeWidth={2.25} />
      )}
    </Pressable>
  );
};

const ColorSwatch = ({ token }: { token: ColorToken }) => {
  const styles = useStyles();
  const { colors } = useTheme();
  const { isWide } = useResponsive();
  return (
    <View style={[styles.swatch, { width: isWide ? 176 : "46%" }]}>
      <View style={[styles.chip, { backgroundColor: colors[token] }]} />
      <View style={styles.swatchText}>
        <Text variant="label" numberOfLines={1}>
          {token}
        </Text>
        <Text
          variant="caption"
          tone="subtle"
          numberOfLines={1}
          style={{ fontFamily: "mono" }}
        >
          {colors[token].replace("rgba", "").replaceAll(" ", "")}
        </Text>
      </View>
    </View>
  );
};

const TypeRow = ({
  name,
  detail,
  children,
}: {
  name: string;
  detail: string;
  children: ReactNode;
}) => {
  const styles = useStyles();
  const { isWide } = useResponsive();
  return (
    <View style={[styles.typeRow, isWide && styles.typeRowWide]}>
      <View style={isWide ? styles.typeMetaWide : styles.typeMeta}>
        <Text variant="mono">{name}</Text>
        <Text variant="caption" tone="subtle" tabular>
          {detail}
        </Text>
      </View>
      {children}
    </View>
  );
};

const useStyles = createThemedStyles(({ borders, colors, radii, spacing }) => ({
  panel: { overflow: "hidden" },
  presetRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.md,
    minHeight: 56,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
  presetDivider: {
    borderTopColor: colors.border,
    borderTopWidth: borders.width,
  },
  presetHovered: { backgroundColor: colors.surfaceSubtle },
  presetText: { flex: 1 },
  groups: { gap: spacing.xl },
  group: { gap: spacing.md },
  swatches: {
    columnGap: spacing.lg,
    flexDirection: "row",
    flexWrap: "wrap",
    rowGap: spacing.md,
  },
  swatch: { alignItems: "center", flexDirection: "row", gap: spacing.md },
  chip: {
    borderColor: colors.borderStrong,
    borderRadius: radii.md,
    borderWidth: borders.width,
    height: 36,
    width: 36,
  },
  swatchText: { flex: 1, minWidth: 0 },
  typeRow: {
    borderBottomColor: colors.border,
    borderBottomWidth: borders.width,
    gap: spacing.sm,
    paddingVertical: spacing.md,
  },
  typeRowWide: { alignItems: "center", flexDirection: "row" },
  typeMeta: { alignItems: "center", flexDirection: "row", gap: spacing.md },
  typeMetaWide: { width: 160 },
  scale: { gap: spacing.sm },
  spacingRow: { alignItems: "center", flexDirection: "row" },
  scaleName: { width: 56 },
  scaleValue: { width: 40 },
  spacingBar: { backgroundColor: colors.accent, height: 12 },
  radii: { flexDirection: "row", flexWrap: "wrap", gap: spacing.xl },
  radiusItem: { alignItems: "center", gap: spacing.xxs },
  radiusBox: {
    backgroundColor: colors.surface,
    borderColor: colors.controlBorder,
    borderWidth: borders.width,
    height: 56,
    marginBottom: spacing.xs,
    width: 56,
  },
}));

export default TokensAndThemes;
