import {
  Badge,
  Button,
  createThemedStyles,
  ResponsiveGrid,
  Text,
  ThemeProvider,
  useFocusRing,
  useInteraction,
  useReducedMotion,
  useTheme,
  type ThemeMotion,
} from "@phouse/ui";
import { useEffect, useRef, useState } from "react";
import { Animated, Easing, Platform, Pressable, View } from "react-native";
import { applySkin, withSystemFonts } from "../themeBuilder/customTheme";
import { skins, type SkinName } from "../themeBuilder/skins";
import { skinThemes } from "../themeBuilder/skinThemes";
import { useThemeBuilder } from "../themeBuilder/ThemeBuilderContext";

/** The same two movements in every world, started together. */
export const MotionComparison = () => {
  const styles = useStyles();
  const { customization, setCustomization, fontsReady } = useThemeBuilder();
  const [atEnd, setAtEnd] = useState(false);
  return (
    <View style={styles.comparison}>
      <Button
        onPress={() => setAtEnd(!atEnd)}
        style={styles.play}
        testID="motion-play"
      >
        Play all ten
      </Button>
      <View role="radiogroup" aria-label="Skin motion">
        <ResponsiveGrid columns={{ sm: 1, md: 2 }} gap="md">
          {skinThemes.map(({ name, theme }) => (
            <ThemeProvider
              key={name}
              preset={fontsReady ? theme : withSystemFonts(theme)}
            >
              <SkinMotion
                name={name}
                atEnd={atEnd}
                selected={name === customization.skin}
                onPress={() => setCustomization(applySkin(name))}
              />
            </ThemeProvider>
          ))}
        </ResponsiveGrid>
      </View>
    </View>
  );
};

const SkinMotion = ({
  name,
  atEnd,
  selected,
  onPress,
}: {
  name: SkinName;
  atEnd: boolean;
  selected: boolean;
  onPress: () => void;
}) => {
  const styles = useStyles();
  const { motion } = useTheme();
  const { hovered, focusVisible, interactionProps } = useInteraction();
  const focusRing = useFocusRing(focusVisible || selected);
  const { duration, spring } = motion;
  return (
    <Pressable
      {...interactionProps}
      role="radio"
      aria-checked={selected}
      aria-label={`Use ${skins[name].label}`}
      onPress={onPress}
      testID={`motion-skin-${name}`}
      style={[styles.tile, hovered && styles.tileHovered, focusRing]}
    >
      <View style={styles.tileHeader}>
        <Text variant="label" style={styles.tileTitle}>
          {skins[name].label}
        </Text>
        {selected && (
          <Badge size="sm" tone="success">
            Active
          </Badge>
        )}
      </View>
      <Runner atEnd={atEnd} kind="spring" motion={motion} />
      <Text variant="caption" tone="muted">
        Spring {spring.stiffness} / {spring.damping}
      </Text>
      <Runner atEnd={atEnd} kind="curve" motion={motion} />
      <Text variant="caption" tone="muted">
        Enter {duration.normal} ms, exit {duration.fast} ms
      </Text>
    </Pressable>
  );
};

/** A block that crosses its track with the spring or the enter curve. */
const Runner = ({
  atEnd,
  kind,
  motion,
}: {
  atEnd: boolean;
  kind: "spring" | "curve";
  motion: ThemeMotion;
}) => {
  const styles = useStyles();
  const reduced = useReducedMotion();
  const [width, setWidth] = useState(0);
  const [progress] = useState(() => new Animated.Value(atEnd ? 1 : 0));
  const lastGoal = useRef(atEnd);
  useEffect(() => {
    if (lastGoal.current === atEnd) return;
    lastGoal.current = atEnd;
    const toValue = atEnd ? 1 : 0;
    const useNativeDriver = Platform.OS !== "web";
    const animation =
      kind === "spring" && !reduced
        ? Animated.spring(progress, {
            toValue,
            ...motion.spring,
            restDisplacementThreshold: 0.002,
            restSpeedThreshold: 0.02,
            useNativeDriver,
          })
        : Animated.timing(progress, {
            toValue,
            duration: reduced ? 0 : motion.duration.normal,
            easing: Easing.bezier(...motion.easing.enter),
            useNativeDriver,
          });
    animation.start();
    return () => animation.stop();
  }, [atEnd, kind, motion, reduced, progress]);
  return (
    <View
      style={styles.track}
      onLayout={({ nativeEvent }) => setWidth(nativeEvent.layout.width)}
    >
      <Animated.View
        style={[
          styles.block,
          {
            transform: [
              {
                translateX: progress.interpolate({
                  inputRange: [0, 1],
                  // Room at both ends for a spring that goes too far.
                  outputRange: [
                    width * overshootRoom,
                    Math.max(0, width * (1 - overshootRoom) - blockWidth),
                  ],
                }),
              },
            ],
          },
        ]}
      />
    </View>
  );
};

const blockWidth = 28;
const overshootRoom = 0.18;

const useStyles = createThemedStyles(({ borders, colors, radii, spacing }) => ({
  comparison: { gap: spacing.lg },
  play: { alignSelf: "flex-start" },
  tile: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radii.lg,
    borderWidth: borders.width,
    flexGrow: 1,
    gap: 6,
    padding: 14,
  },
  tileHovered: { backgroundColor: colors.surfaceHover },
  tileHeader: {
    alignItems: "center",
    flexDirection: "row",
    gap: 8,
    minHeight: 24,
  },
  tileTitle: { flex: 1 },
  track: {
    backgroundColor: colors.surfacePressed,
    borderRadius: radii.sm,
    height: 16,
    overflow: "hidden",
  },
  block: {
    backgroundColor: colors.accentText,
    borderRadius: radii.sm,
    height: 16,
    width: blockWidth,
  },
}));
