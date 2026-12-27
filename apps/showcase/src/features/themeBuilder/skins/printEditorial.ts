import { noShadow } from "@phouse/ui/tokens/shadows";
import { fontFaces } from "../../../config/fontFaces";
import { buttons, combine, fields, openCards, overlays, panels } from "./parts";
import type { Skin } from "./skin";

const clear = { backgroundColor: "transparent" } as const;

/** A printed page: one serif, ink rules, and nothing boxed in. */
export const printEditorial: Skin = {
  label: "Print Editorial",
  description: "Serif throughout, linen paper, ink rules, underlined fields.",
  base: "warmLight",
  feel: { radius: "sharp", density: "spacious", borderWeight: "hairline" },
  look: {
    colors: {
      canvas: "#F7F3EB",
      surface: "#F7F3EB",
      surfaceRaised: "#FFFDF8",
      surfaceSubtle: "#EFE8DB",
      surfaceHover: "#EEE6D8",
      surfacePressed: "#E3D8C5",
      border: "#D8CCB9",
      borderStrong: "#6B5D50",
      controlBorder: "#6B5D50",
      text: "#1F1915",
      textMuted: "#51463D",
      textSubtle: "#65584D",
      accent: "#A63A1F",
      danger: "#A3123A",
      dangerHover: "#8C0F31",
      dangerPressed: "#750C29",
      dangerText: "#8F1033",
      dangerSoft: "#F6DFE2",
    },
    fonts: {
      sans: fontFaces.newsreader,
      heading: fontFaces.newsreader,
      mono: fontFaces.jetbrains,
    },
    typography: {
      display: {
        fontSize: 52,
        lineHeight: 56,
        fontWeight: "500",
        letterSpacing: -1.4,
      },
      title: {
        fontSize: 30,
        lineHeight: 36,
        fontWeight: "500",
        letterSpacing: -0.6,
      },
      section: {
        fontSize: 24,
        lineHeight: 30,
        fontWeight: "500",
        letterSpacing: -0.3,
      },
      body: { fontSize: 18, lineHeight: 27 },
      control: { fontSize: 17, lineHeight: 24 },
      label: { fontSize: 16, lineHeight: 22 },
      caption: { fontSize: 14, lineHeight: 19, letterSpacing: 0 },
    },
    density: "spacious",
    spacing: { lg: 20, xl: 32, xxl: 48 },
    radii: { sm: 0, md: 0, lg: 0, xl: 0 },
    shadows: { sm: noShadow, md: noShadow },
    // Slow and even, like a page that turns.
    motion: {
      duration: { instant: 120, fast: 220, normal: 420, slow: 560 },
      easing: {
        standard: [0.45, 0, 0.15, 1],
        enter: [0.22, 1, 0.36, 1],
        exit: [0.5, 0, 0.75, 0.4],
      },
      spring: { stiffness: 170, damping: 26, mass: 1 },
      scale: { press: 0.99, popover: 0.985, dialog: 0.985 },
      distance: { slide: 14, toast: 20 },
    },
    components: ({ colors }) => {
      const marked = {
        ...clear,
        borderBottomColor: colors.accent,
        borderBottomWidth: 2,
        borderRadius: 0,
      };
      return combine(
        panels({
          ...clear,
          borderBottomColor: colors.border,
          borderBottomWidth: 1,
          borderRadius: 0,
          borderTopColor: colors.text,
          borderTopWidth: 1,
          borderWidth: 0,
        }),
        openCards,
        overlays({ borderColor: colors.text }),
        fields({
          box: {
            ...clear,
            borderBottomWidth: 1,
            borderRadius: 0,
            borderWidth: 0,
            paddingHorizontal: 0,
          },
          focused: { borderBottomWidth: 2, boxShadow: "none" },
          invalid: { borderBottomWidth: 2, boxShadow: "none" },
          disabled: { borderBottomColor: colors.border },
          label: { color: colors.textMuted },
        }),
        buttons(
          {
            root: { borderRadius: 0 },
            secondary: { borderWidth: 0 },
            // A quiet action is underlined words, as in print.
            outline: {
              ...clear,
              borderBottomColor: colors.text,
              borderBottomWidth: 1,
              borderWidth: 0,
              paddingHorizontal: 2,
            },
          },
          { fontSize: 17, lineHeight: 22 },
        ),
        {
          AppShell: { sidebarExpanded: { width: 296 } },
          AiChatPanel: {
            header: { paddingHorizontal: 0 },
            userMessage: {
              ...clear,
              borderLeftColor: colors.accent,
              borderLeftWidth: 2,
              borderRadius: 0,
              borderWidth: 0,
            },
            toolCall: { ...clear, borderRadius: 0, borderWidth: 0 },
            suggestion: {
              borderBottomColor: colors.border,
              borderBottomWidth: 1,
              borderWidth: 0,
              paddingHorizontal: 0,
            },
          },
          Badge: {
            root: { ...clear, borderWidth: 0, paddingHorizontal: 0 },
            // Plain words need a dot to carry the color.
            dot: { display: "flex" },
            label: { fontSize: 15, lineHeight: 20 },
          },
          Banner: {
            root: {
              ...clear,
              borderBottomWidth: 1,
              borderColor: colors.text,
              borderTopWidth: 1,
              paddingHorizontal: 0,
            },
          },
          Checkbox: {
            box: clear,
            boxChecked: { backgroundColor: colors.accent },
          },
          FilterPills: {
            root: { gap: 8 },
            pill: { borderRadius: 0, borderWidth: 0 },
            pillSelected: marked,
          },
          HitlActionCard: {
            root: { borderBottomColor: colors.text },
          },
          RecordTable: {
            headerRow: {
              backgroundColor: colors.canvas,
              borderBottomColor: colors.text,
              paddingHorizontal: 0,
            },
            headerText: {
              color: colors.textMuted,
              fontSize: 12,
              fontWeight: "600",
              letterSpacing: 1.3,
              textTransform: "uppercase",
            },
            row: { paddingHorizontal: 0 },
            card: {
              ...clear,
              borderBottomWidth: 1,
              borderRadius: 0,
              borderWidth: 0,
              paddingHorizontal: 0,
            },
            footer: { ...clear, paddingHorizontal: 0 },
          },
          SegmentedControl: {
            root: {
              ...clear,
              borderBottomColor: colors.border,
              borderBottomWidth: 1,
              borderWidth: 0,
            },
            indicator: { ...marked, borderWidth: 0 },
          },
          Accordion: {
            title: { fontFamily: "heading", fontSize: 19, lineHeight: 25 },
            titleOpen: { color: colors.accentText },
          },
          SideMenu: {
            sectionTitle: {
              fontSize: 14,
              fontWeight: "400",
              letterSpacing: 0,
              paddingHorizontal: 12,
              textTransform: "none",
            },
            itemActive: clear,
            itemLabel: { fontSize: 17, lineHeight: 22, fontWeight: "400" },
            itemLabelActive: { color: colors.accentText, fontWeight: "700" },
          },
          Switch: {
            track: {
              ...clear,
              borderColor: colors.controlBorder,
              borderWidth: 1,
              height: 24,
              padding: 3,
              width: 44,
            },
            trackOn: {
              backgroundColor: colors.accent,
              borderColor: colors.accent,
            },
            knob: { backgroundColor: colors.controlBorder },
            knobOn: { backgroundColor: colors.onAccent },
          },
          Tabs: { labelSelected: { fontWeight: "700" } },
        },
      );
    },
  },
};
