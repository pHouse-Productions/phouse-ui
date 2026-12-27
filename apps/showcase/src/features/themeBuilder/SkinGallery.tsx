import {
  Badge,
  createThemedStyles,
  ResponsiveGrid,
  Text,
  ThemeProvider,
  useFocusRing,
  useInteraction,
  type Theme,
} from "@phouse/ui";
import { useMemo } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { applySkin, withSystemFonts } from "./customTheme";
import { SkinPreview } from "./SkinPreview";
import { skins, type SkinName } from "./skins";
import { skinThemes } from "./skinThemes";
import { useThemeBuilder } from "./ThemeBuilderContext";

/** All skins side by side, each a small live screen in its own theme. */
export const SkinGallery = () => {
  const { customization, setCustomization } = useThemeBuilder();
  return (
    <View role="radiogroup" aria-label="Visual worlds" testID="skin-gallery">
      <ResponsiveGrid columns={{ sm: 1, lg: 2 }} gap="xl">
        {skinThemes.map(({ name, theme }) => (
          <SkinTile
            key={name}
            name={name}
            theme={theme}
            selected={name === customization.skin}
            onPress={() => setCustomization(applySkin(name))}
          />
        ))}
      </ResponsiveGrid>
    </View>
  );
};

const SkinTile = ({
  name,
  theme,
  selected,
  onPress,
}: {
  name: SkinName;
  theme: Theme;
  selected: boolean;
  onPress: () => void;
}) => {
  // The frame, ring and caption belong to the page, so they use its theme.
  const styles = useStyles();
  const { fontsReady } = useThemeBuilder();
  const preview = useMemo(
    () => (fontsReady ? theme : withSystemFonts(theme)),
    [fontsReady, theme],
  );
  const { focusVisible, interactionProps } = useInteraction();
  const focusRing = useFocusRing(focusVisible || selected);
  const { label, description } = skins[name];
  return (
    <View style={styles.tile}>
      <View style={styles.frame}>
        <ThemeProvider preset={preview}>
          <SkinPreview title={label} />
        </ThemeProvider>
      </View>
      <View style={styles.caption}>
        <View style={styles.captionText}>
          <Text variant="label">{label}</Text>
          <Text variant="caption" tone="muted">
            {description}
          </Text>
        </View>
        {selected && (
          <Badge size="sm" tone="success">
            Active
          </Badge>
        )}
      </View>
      {/* On top of the sample, so the whole tile is one choice. */}
      <Pressable
        {...interactionProps}
        role="radio"
        aria-checked={selected}
        aria-label={`${label}. ${description}`}
        onPress={onPress}
        testID={`skin-${name}`}
        style={[styles.target, focusRing]}
      />
    </View>
  );
};

const useStyles = createThemedStyles(({ borders, colors, spacing }) => ({
  tile: { flexGrow: 1 },
  frame: {
    borderColor: colors.controlBorder,
    borderWidth: borders.width,
    flexGrow: 1,
    overflow: "hidden",
  },
  caption: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.md,
    minHeight: 48,
    paddingVertical: spacing.sm,
  },
  captionText: { flex: 1 },
  target: StyleSheet.absoluteFill,
}));
