import { noShadow } from "@phouse/ui/tokens/shadows";
import { fontFaces } from "../../../config/fontFaces";
import { buttons, combine, fields, openCards, overlays, panels } from "./parts";
import type { Skin } from "./skin";

const ink = "#0A0A0A";
const white = "#FFFFFF";
const clear = { backgroundColor: "transparent" } as const;
const note = {
  fontFamily: "mono",
  fontSize: 11,
  letterSpacing: 0,
} as const;

/** Black, white and a grid. Only status dots and errors have a color. */
export const swissMonochrome: Skin = {
  label: "Swiss Monochrome",
  description: "Black on white, giant tight titles, ink rules, mono figures.",
  base: "executiveLight",
  feel: { radius: "sharp", density: "compact", borderWeight: "hairline" },
  look: {
    colors: {
      canvas: white,
      surface: white,
      surfaceRaised: white,
      surfaceSubtle: "#F3F3F3",
      surfaceHover: "#EAEAEA",
      surfacePressed: "#DBDBDB",
      border: ink,
      borderStrong: ink,
      controlBorder: ink,
      text: ink,
      textMuted: "#444444",
      textSubtle: "#636363",
      accent: ink,
      accentText: ink,
      accentSoft: "#EAEAEA",
      focusRing: "#0050FF",
    },
    fonts: {
      sans: fontFaces.archivo,
      mono: fontFaces.jetbrains,
      numeric: fontFaces.jetbrains,
    },
    typography: {
      display: {
        fontSize: 64,
        lineHeight: 62,
        fontWeight: "700",
        letterSpacing: -2.6,
      },
      title: {
        fontSize: 28,
        lineHeight: 32,
        fontWeight: "700",
        letterSpacing: -1.2,
      },
      section: {
        fontSize: 20,
        lineHeight: 24,
        fontWeight: "700",
        letterSpacing: -0.7,
      },
      body: { fontSize: 15, lineHeight: 21, letterSpacing: -0.1 },
      control: { fontSize: 14, lineHeight: 19, letterSpacing: -0.1 },
      label: { fontSize: 13, lineHeight: 18, letterSpacing: -0.1 },
      caption: {
        face: "mono",
        fontSize: 11,
        lineHeight: 16,
        letterSpacing: -0.1,
      },
    },
    density: "compact",
    radii: { sm: 0, md: 0, lg: 0, xl: 0 },
    shadows: { sm: noShadow, md: noShadow, lg: noShadow },
    // Short and plain, with no change of size.
    motion: {
      duration: { instant: 40, fast: 80, normal: 120, slow: 160 },
      easing: {
        standard: [0.4, 0, 0.2, 1],
        enter: [0, 0, 0.2, 1],
        exit: [0.4, 0, 1, 1],
      },
      spring: { stiffness: 800, damping: 57, mass: 1 },
      scale: { press: 0.98, popover: 1, dialog: 1 },
      distance: { slide: 6, toast: 6 },
    },
    components: ({ colors }) => {
      const inverted = { backgroundColor: colors.accent, borderRadius: 0 };
      return combine(
        panels({
          ...clear,
          borderTopColor: ink,
          borderTopWidth: 2,
          borderWidth: 0,
        }),
        openCards,
        overlays({ borderWidth: 1 }),
        fields({ box: clear, label: { fontWeight: "700" } }),
        buttons({}, { fontWeight: "700", letterSpacing: -0.2 }),
        {
          AiChatPanel: {
            header: { paddingHorizontal: 0 },
            userMessage: { ...inverted, borderWidth: 0 },
            userText: { color: colors.onAccent },
            toolCall: { ...clear, borderRadius: 0, borderWidth: 0 },
          },
          Badge: {
            root: { ...clear, borderWidth: 0, gap: 8, paddingHorizontal: 0 },
            // The words have no fill here, so a dot carries the color.
            dot: { borderRadius: 0, display: "flex", height: 8, width: 8 },
            label: { color: colors.text, fontSize: 12 },
          },
          Banner: { root: { borderLeftColor: ink, borderLeftWidth: 4 } },
          FilterBar: { chip: { ...clear, borderColor: ink, borderRadius: 0 } },
          FilterPills: {
            root: { gap: 0 },
            pill: { borderRadius: 0 },
            pillSelected: { ...inverted, borderColor: colors.accent },
            labelSelected: { color: colors.onAccent },
            countSelected: { color: colors.onAccent },
          },
          HitlActionCard: { root: { borderBottomWidth: 1 } },
          RecordTable: {
            headerRow: { backgroundColor: colors.canvas, paddingHorizontal: 0 },
            headerText: { ...note, color: colors.textMuted },
            row: { borderTopColor: "#CFCFCF", paddingHorizontal: 0 },
            card: {
              ...clear,
              borderColor: "#CFCFCF",
              borderBottomWidth: 1,
              borderWidth: 0,
              paddingHorizontal: 0,
            },
            footer: {
              ...clear,
              borderTopColor: "#CFCFCF",
              paddingHorizontal: 0,
            },
          },
          SegmentedControl: {
            root: clear,
            indicator: { ...inverted, borderColor: colors.accent },
            labelSelected: { color: colors.onAccent },
          },
          Accordion: { title: { fontWeight: "700" }, headerHovered: clear },
          SideMenu: {
            sectionTitle: { ...note, fontWeight: "400", textTransform: "none" },
            item: { borderRadius: 0 },
            itemActive: inverted,
            itemLabelActive: { color: colors.onAccent, fontWeight: "700" },
          },
          Switch: {
            track: { borderRadius: 0 },
            knob: { borderRadius: 0 },
          },
          Tabs: { labelSelected: { fontWeight: "700" } },
        },
      );
    },
  },
};
