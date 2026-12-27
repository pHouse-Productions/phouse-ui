import { noShadow } from "@phouse/ui/tokens/shadows";
import { fontFaces } from "../../../config/fontFaces";
import { buttons, combine, fields, openCards, panels } from "./parts";
import type { Skin } from "./skin";

const pit = "#0B0A08";
const clear = { backgroundColor: "transparent" } as const;
const engraved = {
  fontSize: 11,
  letterSpacing: 1.8,
  lineHeight: 16,
  textTransform: "uppercase",
} as const;

/** A private salon: light serif titles, engraved capitals, bronze threads. */
export const champagneNoir: Skin = {
  label: "Champagne Noir",
  description: "Light serif titles, engraved capitals, gold on warm black.",
  base: "warmDark",
  feel: { radius: "standard", density: "spacious", borderWeight: "hairline" },
  look: {
    colors: {
      canvas: "#11100E",
      surface: "#171511",
      surfaceRaised: "#1C1915",
      surfaceSubtle: "#1F1C17",
      surfaceHover: "#25211A",
      surfacePressed: "#312B21",
      border: "#383126",
      borderStrong: "#5E5039",
      controlBorder: "#8C7A5B",
      text: "#F2EADB",
      textMuted: "#C2B69F",
      textSubtle: "#A3967F",
      textInverse: "#11100E",
      accent: "#D4AF61",
    },
    fonts: {
      sans: fontFaces.jakarta,
      heading: fontFaces.newsreader,
      mono: fontFaces.jetbrains,
    },
    typography: {
      display: {
        fontSize: 50,
        lineHeight: 58,
        fontWeight: "400",
        letterSpacing: -1,
      },
      title: {
        fontSize: 30,
        lineHeight: 38,
        fontWeight: "400",
        letterSpacing: -0.4,
      },
      section: {
        fontSize: 23,
        lineHeight: 30,
        fontWeight: "400",
        letterSpacing: 0,
      },
      body: { fontSize: 15, lineHeight: 25, letterSpacing: 0.1 },
      control: { fontSize: 14, lineHeight: 21, letterSpacing: 0.1 },
      label: { lineHeight: 20, letterSpacing: 0.2 },
      caption: { lineHeight: 18, letterSpacing: 0.3 },
    },
    density: "spacious",
    spacing: { xl: 32, xxl: 48 },
    radii: { sm: 2, md: 2, lg: 4, xl: 4 },
    shadows: { sm: noShadow, md: noShadow },
    // A long, unhurried glide.
    motion: {
      duration: { instant: 140, fast: 260, normal: 480, slow: 640 },
      easing: {
        standard: [0.6, 0, 0.1, 1],
        enter: [0.19, 1, 0.22, 1],
        exit: [0.6, 0, 0.8, 0.3],
      },
      spring: { stiffness: 140, damping: 24, mass: 1 },
      scale: { press: 0.985, popover: 0.985, dialog: 0.985 },
      distance: { slide: 18, toast: 24 },
    },
    components: ({ colors, radii }) => {
      const thread = {
        ...clear,
        borderBottomColor: colors.border,
        borderBottomWidth: 1,
        borderRadius: 0,
        borderTopColor: colors.accent,
        borderTopWidth: 1,
        borderWidth: 0,
      };
      return combine(
        panels(thread),
        openCards,
        fields({
          box: { backgroundColor: pit, borderColor: colors.border },
          focused: { borderColor: colors.accent },
          invalid: { borderColor: colors.danger },
          label: { ...engraved, color: colors.textMuted },
        }),
        buttons(
          { outline: { ...clear, borderColor: colors.borderStrong } },
          { ...engraved, fontSize: 12 },
        ),
        {
          AiChatPanel: {
            header: { paddingHorizontal: 0 },
            userMessage: { borderColor: colors.borderStrong, borderRadius: 2 },
            toolCall: { ...clear, borderRadius: 2 },
          },
          AppShell: {
            sidebarExpanded: { width: 280 },
            sidebar: { backgroundColor: pit },
            title: { ...engraved, color: colors.textMuted },
            topBar: { ...clear, borderBottomWidth: 0 },
          },
          Badge: {
            root: {
              ...clear,
              borderRadius: radii.sm,
              borderWidth: 1,
              paddingHorizontal: 10,
            },
            neutral: { borderColor: colors.borderStrong },
            accent: { borderColor: colors.accent },
            success: { borderColor: colors.borderStrong },
            warning: { borderColor: colors.borderStrong },
            danger: { borderColor: colors.borderStrong },
            dot: { display: "flex", height: 5, width: 5 },
            label: { ...engraved, fontSize: 10, letterSpacing: 1.2 },
          },
          FilterPills: {
            pill: { borderRadius: 2 },
            pillSelected: { ...clear, borderColor: colors.accent },
          },
          HitlActionCard: { root: { borderBottomColor: colors.borderStrong } },
          RecordTable: {
            headerRow: {
              backgroundColor: colors.canvas,
              borderBottomColor: colors.border,
              paddingHorizontal: 0,
            },
            headerText: { ...engraved, color: colors.accentText, fontSize: 10 },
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
            root: clear,
            indicator: { ...clear, borderColor: colors.accent },
            labelSelected: { color: colors.accentText },
          },
          Accordion: {
            title: {
              fontFamily: "heading",
              fontSize: 19,
              fontWeight: "400",
              lineHeight: 26,
            },
            titleOpen: { color: colors.accentText },
          },
          SideMenu: {
            sectionTitle: { ...engraved, fontSize: 10, fontWeight: "500" },
            item: {
              borderLeftColor: "transparent",
              borderLeftWidth: 1,
              borderRadius: 0,
            },
            itemActive: { ...clear, borderLeftColor: colors.accent },
            itemLabel: { fontWeight: "400" },
            itemLabelActive: { color: colors.accentText },
          },
          SideMenuBrand: {
            name: {
              fontFamily: "heading",
              fontSize: 22,
              lineHeight: 28,
              fontWeight: "400",
            },
          },
          Tabs: { label: engraved },
        },
      );
    },
  },
};
