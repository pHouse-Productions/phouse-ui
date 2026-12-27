import { noShadow } from "@phouse/ui/tokens/shadows";
import { fontFaces } from "../../../config/fontFaces";
import { buttons, combine, fields } from "./parts";
import type { Skin } from "./skin";

const caps = { letterSpacing: 0.8, textTransform: "uppercase" } as const;

/** An operations console: one mono face, a graphite grid, dense rows. */
export const terminalOps: Skin = {
  label: "Terminal Ops",
  description: "All mono, dense graphite grid, capitals and phosphor green.",
  base: "executiveDark",
  feel: { radius: "sharp", density: "dense", borderWeight: "hairline" },
  look: {
    colors: {
      canvas: "#090B0E",
      surface: "#0C0F13",
      surfaceRaised: "#11151A",
      surfaceSubtle: "#12171D",
      surfaceHover: "#182028",
      surfacePressed: "#202A34",
      border: "#252E37",
      borderStrong: "#364350",
      controlBorder: "#6A7988",
      text: "#D8E4DD",
      textMuted: "#9FB0AA",
      textSubtle: "#8C9C96",
      textInverse: "#090B0E",
      accent: "#10B981",
      success: "#8BC53F",
      successText: "#A9DA68",
      successSoft: "#1C2B0C",
      warning: "#E5B53B",
      warningText: "#F0C75E",
      warningSoft: "#2B230D",
      danger: "#D33A3A",
      dangerText: "#FF8A80",
      dangerSoft: "#331416",
    },
    fonts: {
      sans: fontFaces.jetbrains,
      heading: fontFaces.jetbrains,
      mono: fontFaces.jetbrains,
    },
    typography: {
      display: {
        fontSize: 20,
        lineHeight: 26,
        fontWeight: "700",
        letterSpacing: 1,
        textTransform: "uppercase",
      },
      title: {
        fontSize: 17,
        lineHeight: 22,
        fontWeight: "700",
        letterSpacing: 0,
      },
      section: { ...caps, fontSize: 13, lineHeight: 18, fontWeight: "700" },
      body: { fontSize: 13, lineHeight: 19 },
      control: { fontSize: 12, lineHeight: 17 },
      label: { fontSize: 12, lineHeight: 17 },
      caption: { fontSize: 11, lineHeight: 15, letterSpacing: 0 },
      mono: { fontSize: 12, lineHeight: 18 },
    },
    density: "dense",
    spacing: { sm: 6, md: 10, lg: 14, xl: 18, xxl: 20, xxxl: 32 },
    radii: { sm: 0, md: 0, lg: 0, xl: 0 },
    shadows: { sm: noShadow, md: noShadow },
    // Snaps like a redraw of the screen.
    motion: {
      duration: { instant: 30, fast: 60, normal: 90, slow: 120 },
      easing: {
        standard: [0, 0, 0.2, 1],
        enter: [0, 0, 0.2, 1],
        exit: [0.4, 0, 1, 1],
      },
      spring: { stiffness: 900, damping: 60, mass: 1 },
      scale: { press: 0.98, popover: 0.99, dialog: 0.99 },
      distance: { slide: 2, toast: 4 },
    },
    components: ({ colors, radii }) => {
      const gridCell = {
        alignSelf: "stretch",
        borderRightColor: colors.border,
        borderRightWidth: 1,
        paddingHorizontal: 10,
      } as const;
      const tag = { ...caps, fontSize: 11, lineHeight: 15 } as const;
      return combine(
        fields({
          box: { backgroundColor: "#05070A" },
          label: { ...tag, color: colors.textMuted },
          text: { color: colors.accentText },
          quietText: { color: colors.textSubtle },
        }),
        buttons(
          {
            secondary: { borderColor: colors.borderStrong },
            outline: { backgroundColor: "transparent" },
          },
          { ...tag, fontWeight: "700" },
        ),
        {
          AiChatPanel: {
            userMessage: {
              backgroundColor: colors.accentSoft,
              borderColor: colors.accent,
            },
            toolCall: { borderRadius: 0 },
          },
          AppShell: {
            sidebar: { backgroundColor: colors.canvas },
            title: { ...tag, color: colors.accentText },
            topBar: { backgroundColor: colors.canvas },
          },
          Badge: {
            root: {
              backgroundColor: "transparent",
              borderRadius: radii.sm,
              borderWidth: 1,
            },
            neutral: { borderColor: colors.borderStrong },
            accent: { borderColor: colors.accent },
            success: { borderColor: colors.success },
            warning: { borderColor: colors.warning },
            danger: { borderColor: colors.danger },
            dot: { borderRadius: 0 },
            label: { ...tag, fontWeight: "600", letterSpacing: 0.5 },
          },
          FilterBar: { chip: { borderRadius: 0 } },
          FilterPills: {
            pill: { borderColor: colors.border, borderRadius: 0 },
            pillSelected: { borderColor: colors.accent },
            label: tag,
          },
          RecordTable: {
            headerRow: {
              backgroundColor: colors.surfaceSubtle,
              gap: 0,
              paddingHorizontal: 0,
            },
            headerCell: gridCell,
            headerText: { ...tag, color: colors.textMuted, fontWeight: "600" },
            row: { gap: 0, paddingHorizontal: 0, paddingVertical: 0 },
            rowAlternate: { backgroundColor: "#0F1318" },
            rowHovered: { backgroundColor: colors.accentSoft },
            cell: { ...gridCell, paddingVertical: 3 },
          },
          SegmentedControl: {
            indicator: {
              backgroundColor: colors.accentSoft,
              borderColor: colors.accent,
            },
            label: tag,
            labelSelected: { color: colors.accentText },
          },
          Accordion: {
            item: { borderLeftColor: "transparent", borderLeftWidth: 2 },
            itemOpen: { borderLeftColor: colors.accent },
            title: tag,
            titleOpen: { color: colors.accentText },
          },
          SideMenu: {
            item: { borderLeftColor: "transparent", borderLeftWidth: 2 },
            itemActive: { borderLeftColor: colors.accent },
            itemLabel: tag,
            sectionTitle: { fontSize: 11, letterSpacing: 1.4 },
          },
          Switch: {
            track: { borderRadius: 0, height: 20 },
            knob: { borderRadius: 0, height: 14, width: 14 },
          },
          Tabs: { label: tag, labelSelected: { color: colors.accentText } },
        },
      );
    },
  },
};
