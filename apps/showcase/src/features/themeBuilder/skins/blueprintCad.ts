import { noShadow } from "@phouse/ui/tokens/shadows";
import { fontFaces } from "../../../config/fontFaces";
import { buttons, combine, fields } from "./parts";
import type { Skin } from "./skin";

const drafted = { fontFamily: "mono", letterSpacing: 0.4 } as const;
const clear = { backgroundColor: "transparent" } as const;

/** A drafting sheet: chalk text, cyan lines, dashed parts and mono figures. */
export const blueprintCad: Skin = {
  label: "Blueprint CAD",
  description: "Prussian blue sheet, cyan lines, dashed tags, mono figures.",
  base: "midnight",
  feel: { radius: "sharp", density: "regular", borderWeight: "medium" },
  look: {
    colors: {
      canvas: "#0C1B2E",
      surface: "#122640",
      surfaceRaised: "#152C49",
      surfaceSubtle: "#172F4E",
      surfaceHover: "#1C3A5E",
      surfacePressed: "#24486F",
      border: "#3B6B9B",
      borderStrong: "#4C84B8",
      controlBorder: "#79AEDC",
      text: "#F0F7FC",
      textMuted: "#BDD5E8",
      textSubtle: "#9DBCD6",
      textInverse: "#0C1B2E",
      accent: "#5BC0EB",
      success: "#7ED6A5",
      successText: "#96E3B8",
      warningText: "#FFD27A",
      dangerText: "#FFA8AE",
    },
    fonts: {
      sans: fontFaces.jakarta,
      heading: fontFaces.jetbrains,
      mono: fontFaces.jetbrains,
      numeric: fontFaces.jetbrains,
    },
    typography: {
      display: {
        fontSize: 34,
        lineHeight: 42,
        fontWeight: "400",
        letterSpacing: -1.4,
      },
      title: {
        fontSize: 22,
        lineHeight: 30,
        fontWeight: "500",
        letterSpacing: -0.6,
      },
      section: { fontSize: 17, lineHeight: 24, fontWeight: "500" },
      caption: { face: "mono", fontSize: 12, letterSpacing: -0.2 },
    },
    borders: { width: 1.5, strongWidth: 3 },
    radii: { sm: 0, md: 0, lg: 0, xl: 0 },
    shadows: { sm: noShadow, md: noShadow },
    // Even and exact, like a plotter arm.
    motion: {
      duration: { instant: 60, fast: 110, normal: 170, slow: 220 },
      easing: {
        standard: [0.65, 0, 0.35, 1],
        enter: [0.33, 1, 0.68, 1],
        exit: [0.32, 0, 0.67, 0],
      },
      spring: { stiffness: 600, damping: 49, mass: 1 },
      scale: { press: 0.98, popover: 0.98, dialog: 0.98 },
      distance: { slide: 6, toast: 12 },
    },
    components: ({ colors, radii }) => {
      const dashed = {
        ...clear,
        borderStyle: "dashed",
        borderWidth: 1.5,
      } as const;
      return combine(
        fields({
          box: { backgroundColor: colors.canvas, borderColor: colors.border },
          focused: { borderColor: colors.accent },
          invalid: { borderColor: colors.danger },
          label: { ...drafted, color: colors.accentText, fontSize: 12 },
          text: { fontFamily: "mono" },
        }),
        buttons(
          {
            secondary: { ...dashed, borderColor: colors.accent },
            outline: { ...clear, borderColor: colors.accent },
          },
          { ...drafted, letterSpacing: 0 },
        ),
        {
          AiChatPanel: {
            userMessage: { ...dashed, borderColor: colors.accent },
            toolCall: { ...dashed, borderRadius: 0 },
          },
          AppShell: {
            sidebar: { backgroundColor: colors.canvas },
            title: { ...drafted, color: colors.accentText },
            topBar: { backgroundColor: colors.canvas },
          },
          Badge: {
            root: { ...dashed, borderRadius: radii.sm },
            neutral: { borderColor: colors.textSubtle },
            accent: { borderColor: colors.accent },
            success: { borderColor: colors.success },
            warning: { borderColor: colors.warning },
            danger: { borderColor: colors.dangerText },
            dot: { borderRadius: 0 },
            label: { fontSize: 11 },
          },
          Card: { subtle: { ...dashed, borderColor: colors.border } },
          FilterBar: { chip: { ...dashed, borderColor: colors.accent } },
          FilterPills: {
            pill: { borderRadius: 0 },
            pillSelected: { ...dashed, borderColor: colors.accent },
            label: drafted,
          },
          RecordTable: {
            headerRow: {
              backgroundColor: "#1D4A75",
              borderBottomColor: colors.accent,
            },
            headerText: { ...drafted, color: "#DDF3FD" },
            row: { borderTopColor: "#28507A" },
            card: { borderColor: "#28507A" },
            footer: { borderTopColor: "#28507A" },
            cellText: { fontFamily: "mono", fontSize: 13 },
          },
          SegmentedControl: {
            root: clear,
            indicator: {
              backgroundColor: colors.surfacePressed,
              borderColor: colors.accent,
            },
            label: drafted,
          },
          Accordion: {
            title: drafted,
            titleOpen: { color: colors.accentText },
          },
          SideMenu: {
            sectionTitle: {
              ...drafted,
              fontWeight: "400",
              letterSpacing: 0,
              textTransform: "none",
            },
            item: { borderColor: "transparent", borderWidth: 1.5 },
            itemActive: { ...clear, borderColor: colors.accent },
            itemLabel: { fontFamily: "mono", fontSize: 12 },
          },
          Switch: {
            track: {
              ...clear,
              borderColor: colors.controlBorder,
              borderRadius: 0,
              borderWidth: 1.5,
            },
            trackOn: { borderColor: colors.accent },
            knob: {
              backgroundColor: colors.controlBorder,
              borderRadius: 0,
              height: 13,
              width: 13,
            },
            knobOn: { backgroundColor: colors.accent },
          },
          Tabs: { label: drafted },
        },
      );
    },
  },
};
