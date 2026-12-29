import User from "lucide-react-native/icons/user";
import { useState, type ReactNode } from "react";
import { Image, View } from "react-native";
import { useSlots, type SlotProps } from "../theme/slots";
import { createThemedStyles, useTheme } from "../theme/ThemeProvider";
import { getToneColors, type StatusTone } from "../tokens/theme";
import type { IconComponent } from "./icon";
import { SlotIcon } from "./SlotIcon";
import { Text } from "./Text";

const sizes = {
  xs: { box: 24, text: 10, icon: 14, dot: 8 },
  sm: { box: 32, text: 12, icon: 16, dot: 10 },
  md: { box: 40, text: 14, icon: 20, dot: 12 },
  lg: { box: 56, text: 20, icon: 26, dot: 14 },
} as const;
export type AvatarSize = keyof typeof sizes;

export type AvatarProps = SlotProps<"Avatar"> & {
  /** Who or what this is. Gives the initials and the accessible name. */
  name: string;
  /** A picture. The icon or initials show when it does not load. */
  uri?: string | null;
  /** Shown instead of initials, such as for a server or a team. */
  icon?: IconComponent;
  /** Your own content instead of the icon or initials. */
  children?: ReactNode;
  size?: AvatarSize;
  shape?: "circle" | "rounded";
  /** The soft fill behind an icon or initials. */
  tone?: StatusTone;
  /** Adds a dot in this tone. */
  status?: StatusTone;
  /** What the dot means, such as "Online". Color alone does not say it. */
  statusLabel?: string;
  /** Replaces the accessible name. Pass "" where the name is already beside it. */
  "aria-label"?: string;
  testID?: string;
};

/** The first letter of the first and last words, such as "MC" for "Maria del Cruz". */
export const getInitials = (name: string): string => {
  const letters = name
    .split(/[\s()[\]"“”,]+/)
    .filter(Boolean)
    // Array.from keeps letters outside the basic plane in one piece.
    .map((word) => Array.from(word)[0] ?? "");
  const last = letters.length > 1 ? letters.at(-1) : "";
  return `${letters[0] ?? ""}${last}`.toUpperCase();
};

/** A picture, an icon or initials for a person or a thing. */
export const Avatar = ({
  name,
  uri,
  icon,
  children,
  size = "md",
  shape = "circle",
  tone = "neutral",
  status,
  statusLabel,
  "aria-label": ariaLabel,
  testID,
  styles: slotStyles,
  style,
}: AvatarProps) => {
  const { colors, radii } = useTheme();
  const styles = useStyles();
  const slot = useSlots("Avatar", slotStyles);
  // Kept by address, so a new picture gets its own try.
  const [failedUri, setFailedUri] = useState<string | null>(null);
  const { box, text, icon: iconSize, dot } = sizes[size];
  const palette = getToneColors(colors, tone);
  const initials = getInitials(name);
  const label =
    ariaLabel ?? [name, status && statusLabel].filter(Boolean).join(", ");
  const Icon = icon ?? (initials === "" ? User : undefined);
  const frame = { height: box, width: box };
  return (
    <View
      {...(label === ""
        ? { "aria-hidden": true }
        : { accessible: true, role: "img", "aria-label": label })}
      testID={testID}
      style={slot("root", [styles.root, frame], style)}
    >
      <View
        style={slot("face", [
          styles.face,
          {
            backgroundColor:
              tone === "neutral" ? colors.surfaceHover : palette.soft,
            borderRadius:
              shape === "circle"
                ? radii.full
                : size === "lg"
                  ? radii.lg
                  : radii.md,
          },
        ])}
      >
        {uri && uri !== failedUri ? (
          <Image
            source={{ uri }}
            onError={() => setFailedUri(uri)}
            accessibilityIgnoresInvertColors
            alt=""
            style={frame}
          />
        ) : children != null ? (
          children
        ) : Icon ? (
          <SlotIcon
            icon={Icon}
            size={iconSize}
            color={palette.text}
            style={slot("icon")}
          />
        ) : (
          <Text
            // The box keeps its size, so the letters do too.
            allowFontScaling={false}
            numberOfLines={1}
            style={slot("initials", [
              styles.initials,
              { color: palette.text, fontSize: text, lineHeight: box },
            ])}
          >
            {initials}
          </Text>
        )}
      </View>
      {status && (
        <View
          style={slot("status", [
            styles.status,
            {
              backgroundColor: getToneColors(colors, status).solid,
              height: dot,
              width: dot,
            },
          ])}
        />
      )}
    </View>
  );
};

const useStyles = createThemedStyles(({ colors, radii }) => ({
  root: { flexShrink: 0 },
  face: {
    alignItems: "center",
    flex: 1,
    justifyContent: "center",
    overflow: "hidden",
  },
  initials: { fontWeight: "600", letterSpacing: 0 },
  // The ring in the surface color keeps the dot apart from the picture.
  status: {
    borderColor: colors.surface,
    borderRadius: radii.full,
    borderWidth: 2,
    bottom: -1,
    position: "absolute",
    right: -1,
  },
}));
