import { mixColors } from "@phouse/ui/tokens/contrast";
import { noShadow } from "@phouse/ui/tokens/shadows";
import { fontFaces } from "../../../config/fontFaces";
import { buttons, combine, fields, overlays, panels } from "./parts";
import type { Skin } from "./skin";

const sand = "#EBDDBE";
const mint = "#D3F7E2";

/** Toy-box shapes: every control has a thick lip that squashes on press. */
export const playfulArcade: Skin = {
  label: "Playful Arcade",
  description: "Bubbly type, chunky 3D buttons, sunshine, mint and coral.",
  base: "warmLight",
  feel: { radius: "soft", density: "spacious", borderWeight: "bold" },
  look: {
    headingFont: "sans",
    colors: {
      canvas: "#FFFAEE",
      surface: "#FFFFFF",
      surfaceRaised: "#FFFFFF",
      surfaceSubtle: "#FFF3D9",
      surfaceHover: "#FFEBC2",
      surfacePressed: "#FFDF9E",
      border: sand,
      borderStrong: "#DCC89C",
      controlBorder: "#94794B",
      text: "#33263F",
      textMuted: "#5A4A67",
      textSubtle: "#6B5B77",
      textInverse: "#FFFFFF",
      accent: "#2BD07C",
      onAccent: "#0A2E1B",
      accentSoft: mint,
      accentText: "#0B6B3B",
      success: "#5C9A10",
      successText: "#3B6A06",
      successSoft: "#E4F6BE",
      warning: "#C98500",
      warningText: "#7F5200",
      warningSoft: "#FFEBB0",
      danger: "#F5654F",
      dangerHover: "#FF7863",
      dangerPressed: "#EB5740",
      onDanger: "#3D0B04",
      dangerText: "#A82B18",
      dangerSoft: "#FFE0DA",
    },
    fonts: {
      sans: fontFaces.nunito,
      heading: fontFaces.fredoka,
      mono: fontFaces.jetbrains,
    },
    typography: {
      display: {
        fontSize: 42,
        lineHeight: 48,
        fontWeight: "700",
        letterSpacing: -0.4,
      },
      title: { fontSize: 26, lineHeight: 32, letterSpacing: 0 },
      section: { fontSize: 21, lineHeight: 27, letterSpacing: 0 },
      body: { fontSize: 17, lineHeight: 24, fontWeight: "600" },
      control: { fontSize: 16, lineHeight: 22, fontWeight: "600" },
      label: { fontSize: 15, lineHeight: 20, fontWeight: "700" },
      caption: {
        fontSize: 13,
        lineHeight: 18,
        fontWeight: "600",
        letterSpacing: 0,
      },
    },
    density: "spacious",
    borders: { width: 2, strongWidth: 4 },
    radii: { sm: 10, md: 16, lg: 22, xl: 30 },
    shadows: { sm: noShadow, md: noShadow },
    regions: {
      menu: {
        colors: {
          surface: "#FFE48F",
          surfaceRaised: "#FFE48F",
          surfaceHover: "#FFD966",
          surfacePressed: "#FFCF45",
          surfaceSubtle: "#FFF3D9",
          border: "#F0C64B",
          textSubtle: "#5E4E6A",
          focusRing: "#33263F",
          success: "#0E7A45",
          warning: "#8A5A00",
          danger: "#C23A25",
          dangerHover: "#AC301D",
          dangerPressed: "#952817",
          onDanger: "#FFFFFF",
        },
      },
    },
    // Springs past its mark and bounces back.
    motion: {
      duration: { instant: 90, fast: 160, normal: 320, slow: 420 },
      easing: {
        standard: [0.34, 1.4, 0.64, 1],
        enter: [0.34, 1.56, 0.64, 1],
        exit: [0.5, 0, 0.75, 0],
      },
      spring: { stiffness: 260, damping: 14, mass: 1 },
      scale: { press: 0.94, popover: 0.86, dialog: 0.88 },
      distance: { slide: 14, toast: 32 },
    },
    components: ({ colors, radii }) => {
      const lip = (color: string) => mixColors(color, "#241030", 0.32);
      const raised = { borderBottomWidth: 6 } as const;
      return combine(
        panels(raised),
        overlays(raised),
        fields({
          // A thick top edge makes a field look pressed in.
          box: { backgroundColor: "#FFFDF8", borderTopWidth: 4 },
          disabled: { backgroundColor: colors.surfaceSubtle },
        }),
        buttons(
          {
            root: { borderWidth: 0, borderBottomWidth: 4 },
            primary: { borderBottomColor: lip(colors.accent) },
            danger: { borderBottomColor: lip(colors.danger) },
            secondary: {
              backgroundColor: "#FFD84D",
              borderBottomColor: "#D19F00",
            },
            outline: { borderBottomWidth: 5, borderWidth: 2 },
            ghost: { borderBottomWidth: 0 },
            pressed: {
              borderBottomWidth: 1,
              transform: [{ translateY: 3 }],
            },
            disabled: {
              backgroundColor: "#F2EADB",
              borderBottomColor: "#DCCFB4",
            },
          },
          { fontFamily: "heading", fontWeight: "600", fontSize: 17 },
        ),
        {
          AppShell: { sidebarExpanded: { width: 276 } },
          AiChatPanel: {
            userMessage: {
              backgroundColor: mint,
              borderColor: colors.accent,
              borderBottomRightRadius: 4,
            },
          },
          Badge: {
            root: {
              borderRadius: radii.full,
              borderWidth: 0,
              paddingHorizontal: 12,
            },
            dot: { height: 8, width: 8 },
            label: { fontWeight: "800" },
          },
          Checkbox: {
            box: { borderRadius: 7, height: 24, width: 24 },
          },
          FilterPills: {
            root: { gap: 8 },
            pill: {
              backgroundColor: colors.surface,
              borderBottomWidth: 4,
              borderColor: colors.border,
            },
            pillSelected: {
              backgroundColor: "#FFD84D",
              borderColor: "#D19F00",
            },
            labelSelected: { color: colors.text },
            countSelected: { color: colors.text },
          },
          RecordTable: {
            headerRow: { backgroundColor: "#FFE48F" },
            headerText: {
              color: colors.text,
              fontFamily: "heading",
              fontSize: 15,
              fontWeight: "600",
            },
            row: { borderTopWidth: 0 },
            rowAlternate: { backgroundColor: "#FFF8E8" },
            rowHovered: { backgroundColor: mint },
            card: { borderBottomWidth: 4 },
            footer: { borderTopWidth: 0 },
            cardAlternate: { backgroundColor: "#FFF8E8" },
            cardPressed: { backgroundColor: mint },
          },
          SegmentedControl: {
            root: { borderBottomWidth: 4 },
            indicator: {
              backgroundColor: "#FFD84D",
              borderColor: "#D19F00",
              borderRadius: 12,
            },
          },
          Accordion: {
            title: { fontFamily: "heading", fontWeight: "700" },
            titleOpen: { color: colors.accentText },
          },
          SideMenu: {
            sectionTitle: {
              fontFamily: "heading",
              fontSize: 14,
              letterSpacing: 0,
              textTransform: "none",
            },
            itemLabel: { fontWeight: "700" },
            itemActive: {
              backgroundColor: "#FFFFFF",
              borderBottomColor: "#E0B02E",
              borderBottomWidth: 4,
            },
            itemLabelActive: { color: colors.text, fontWeight: "800" },
            itemIconActive: { color: "#C2331C" },
          },
          Switch: {
            track: { height: 32, padding: 4, width: 56 },
            knob: { height: 24, width: 24 },
            knobOn: { backgroundColor: "#FFFFFF" },
          },
          Tabs: {
            label: { fontFamily: "heading", fontSize: 16, fontWeight: "500" },
            labelSelected: { fontWeight: "600" },
          },
        },
      );
    },
  },
};
