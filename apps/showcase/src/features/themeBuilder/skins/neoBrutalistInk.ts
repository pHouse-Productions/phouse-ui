import { getShadowStyle } from "@phouse/ui/theme/shadowStyle";
import { createShadow, noShadow } from "@phouse/ui/tokens/shadows";
import { fontFaces } from "../../../config/fontFaces";
import { buttons, combine, fields, overlays, panels } from "./parts";
import type { Skin } from "./skin";

const ink = "#111111";
const paper = "#FFFFFF";
const cobalt = "#1D3FFF";
const solid = (offset: number, color = ink) =>
  createShadow({ color, opacity: 1, x: offset, y: offset, blur: 0 });
const flat = getShadowStyle(noShadow);

/** Thick ink, solid offset shadows and loud flat color. Buttons slam down. */
export const neoBrutalistInk: Skin = {
  label: "Neo-Brutalist Ink",
  description: "Thick black outlines, solid offset shadows, signal yellow.",
  base: "warmLight",
  feel: { radius: "sharp", density: "regular", borderWeight: "bold" },
  look: {
    headingFont: "sans",
    colors: {
      canvas: "#FFFDF5",
      surface: paper,
      surfaceRaised: paper,
      surfaceSubtle: "#FFF6CC",
      surfaceHover: "#FFF0A3",
      surfacePressed: "#FFE047",
      border: ink,
      borderStrong: ink,
      controlBorder: ink,
      text: ink,
      textMuted: "#333333",
      textSubtle: "#4D4D4D",
      textInverse: paper,
      accent: "#FFD60A",
      accentSoft: "#FFF0A3",
      accentText: ink,
      focusRing: cobalt,
      success: "#1E9E4A",
      successText: "#0E6A2E",
      successSoft: "#C9F7D6",
      warning: "#E07800",
      warningText: "#8A4300",
      warningSoft: "#FFE2B8",
      danger: "#FF5A3C",
      dangerHover: "#FF7459",
      dangerPressed: "#F2401F",
      onDanger: ink,
      dangerText: "#B01F08",
      dangerSoft: "#FFDDD5",
    },
    fonts: { sans: fontFaces.archivo, mono: fontFaces.jetbrains },
    typography: {
      display: {
        fontSize: 48,
        lineHeight: 48,
        fontWeight: "900",
        letterSpacing: -2,
        textTransform: "uppercase",
      },
      title: {
        fontSize: 26,
        lineHeight: 30,
        fontWeight: "900",
        letterSpacing: -0.9,
      },
      section: {
        fontSize: 20,
        lineHeight: 25,
        fontWeight: "900",
        letterSpacing: -0.5,
      },
      body: { fontSize: 16, lineHeight: 23, fontWeight: "500" },
      control: { fontSize: 15, lineHeight: 21, fontWeight: "500" },
      label: { fontSize: 14, lineHeight: 19, fontWeight: "700" },
      caption: { fontSize: 13, lineHeight: 17, letterSpacing: 0 },
    },
    borders: { width: 2.5, strongWidth: 4 },
    radii: { sm: 2, md: 2, lg: 2, xl: 2 },
    shadows: { sm: noShadow, md: solid(4), lg: solid(8) },
    regions: {
      topBar: {
        colors: {
          surface: "#FFD60A",
          success: "#0E6A2E",
          warning: "#8A4300",
          danger: "#B01F08",
          dangerHover: "#981A06",
          dangerPressed: "#7F1505",
          onDanger: "#FFFFFF",
        },
      },
    },
    // A taut snap that lands a little too far.
    motion: {
      duration: { instant: 40, fast: 90, normal: 150, slow: 190 },
      easing: {
        standard: [0.2, 1, 0.3, 1],
        enter: [0.2, 1.15, 0.3, 1],
        exit: [0.6, 0, 1, 1],
      },
      spring: { stiffness: 900, damping: 42, mass: 1 },
      scale: { press: 0.96, popover: 0.94, dialog: 0.94 },
      distance: { slide: 10, toast: 20 },
    },
    components: ({ colors }) =>
      combine(
        panels(getShadowStyle(solid(6))),
        overlays(getShadowStyle(solid(8))),
        fields({
          box: { backgroundColor: paper },
          focused: {
            ...getShadowStyle(solid(4, cobalt)),
            backgroundColor: "#FFF6CC",
          },
          invalid: getShadowStyle(solid(4, colors.danger)),
          disabled: { backgroundColor: "#E8E6DD", ...flat },
        }),
        buttons(
          {
            root: getShadowStyle(solid(4)),
            primary: { borderColor: ink },
            secondary: { backgroundColor: "#A9C0FF" },
            outline: { backgroundColor: paper },
            danger: { borderColor: ink },
            ghost: flat,
            pressed: {
              ...flat,
              transform: [{ translateX: 4 }, { translateY: 4 }],
            },
            disabled: { ...flat, backgroundColor: "#E8E6DD" },
          },
          { fontWeight: "900", letterSpacing: -0.1 },
        ),
        {
          AiChatPanel: {
            header: { backgroundColor: colors.accent },
            userMessage: { backgroundColor: "#A9C0FF" },
            toolCall: { backgroundColor: paper, borderRadius: 2 },
          },
          Badge: {
            root: { borderColor: ink, borderWidth: 2, borderRadius: 0 },
            neutral: { backgroundColor: paper },
            accent: { backgroundColor: "#A9C0FF" },
            success: { backgroundColor: "#7BE495" },
            warning: { backgroundColor: "#FFB938" },
            danger: { backgroundColor: "#FF8D76" },
            dot: { backgroundColor: ink, borderRadius: 0 },
            label: { color: ink, fontWeight: "700" },
          },
          Banner: { root: { borderColor: ink, borderWidth: 2.5 } },
          Checkbox: {
            box: { height: 22, width: 22 },
            boxChecked: { borderColor: ink },
          },
          FilterBar: {
            chip: { borderColor: ink, borderRadius: 2 },
            badge: { borderColor: ink, borderWidth: 1.5 },
          },
          SearchableFilter: { checkboxSelected: { borderColor: ink } },
          FilterPills: {
            root: { gap: 8 },
            pill: {
              backgroundColor: paper,
              borderColor: ink,
              borderRadius: 2,
            },
            pillSelected: { backgroundColor: ink },
            labelSelected: { color: colors.accent },
            countSelected: { color: colors.accent },
          },
          RecordTable: {
            headerRow: { backgroundColor: cobalt, borderRadius: 0 },
            headerText: { color: paper, fontSize: 14, fontWeight: "900" },
            row: { borderTopWidth: 1.5 },
            card: getShadowStyle(solid(3)),
            footer: { borderRadius: 0 },
          },
          SegmentedControl: {
            root: { backgroundColor: paper },
            indicator: { backgroundColor: colors.accent },
            labelSelected: { fontWeight: "900" },
          },
          Accordion: {
            title: { fontWeight: "900" },
            itemOpen: { backgroundColor: "#FFF6CC" },
          },
          SideMenu: {
            sectionTitle: {
              alignSelf: "flex-start",
              backgroundColor: ink,
              color: paper,
              fontSize: 11,
              letterSpacing: 0.4,
              marginBottom: 4,
              paddingBottom: 2,
              paddingHorizontal: 6,
              paddingTop: 2,
            },
            item: { borderColor: "transparent", borderWidth: 2.5 },
            itemActive: {
              ...getShadowStyle(solid(3)),
              backgroundColor: colors.accent,
              borderColor: ink,
            },
            itemLabelActive: { color: ink, fontWeight: "900" },
          },
          Switch: {
            track: {
              backgroundColor: paper,
              borderColor: ink,
              borderRadius: 2,
              borderWidth: 2.5,
              height: 28,
              padding: 3,
              width: 50,
            },
            trackOn: { backgroundColor: colors.accent },
            knob: {
              backgroundColor: ink,
              borderRadius: 0,
              height: 17,
              width: 17,
            },
          },
          Tabs: {
            tab: {
              borderColor: "transparent",
              borderRadius: 0,
              borderWidth: 2.5,
              paddingHorizontal: 14,
            },
            tabSelected: {
              backgroundColor: colors.accent,
              borderColor: ink,
              borderBottomColor: colors.accent,
            },
            labelSelected: { fontWeight: "900" },
          },
        },
      ),
  },
};
