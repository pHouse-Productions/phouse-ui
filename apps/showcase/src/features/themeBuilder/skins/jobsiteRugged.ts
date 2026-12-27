import { noShadow } from "@phouse/ui/tokens/shadows";
import type { RegionOverrides } from "@phouse/ui/tokens/createTheme";
import { fontFaces } from "../../../config/fontFaces";
import { buttons, combine, fields } from "./parts";
import type { Skin } from "./skin";

const steel = "#1C1F22";
const stencil = {
  fontFamily: "heading",
  fontWeight: "700",
  letterSpacing: 0.5,
  textTransform: "uppercase",
} as const;

const steelFrame: RegionOverrides = {
  base: "executiveDark",
  colors: {
    canvas: steel,
    surface: steel,
    surfaceRaised: steel,
    surfaceSubtle: "#2A2E33",
    surfaceHover: "#2E3338",
    surfacePressed: "#3B4147",
    border: "#3D4349",
    borderStrong: "#5A6269",
    controlBorder: "#858E96",
    text: "#F6F3ED",
    textMuted: "#C9C6BF",
    textSubtle: "#A9A79F",
  },
};

/** Stencilled signs on concrete, framed in dark steel. */
export const jobsiteRugged: Skin = {
  label: "Jobsite Rugged",
  description: "Dark steel frame on concrete, stencil type, safety orange.",
  base: "warmLight",
  feel: { radius: "standard", density: "regular", borderWeight: "bold" },
  look: {
    headingFont: "sans",
    colors: {
      canvas: "#E9E5DE",
      surface: "#F8F6F1",
      surfaceRaised: "#FBF9F5",
      surfaceSubtle: "#DFDAD0",
      surfaceHover: "#D8D2C6",
      surfacePressed: "#CBC3B4",
      border: "#B8B1A4",
      borderStrong: "#4A4F54",
      controlBorder: "#5D6266",
      text: steel,
      textMuted: "#41464A",
      textSubtle: "#53585C",
      accent: "#C84309",
      successText: "#1F5C31",
      warningText: "#744300",
      dangerText: "#982418",
    },
    fonts: {
      sans: fontFaces.jakarta,
      heading: fontFaces.barlowCondensed,
      mono: fontFaces.jetbrains,
    },
    typography: {
      display: {
        fontSize: 50,
        lineHeight: 50,
        fontWeight: "700",
        letterSpacing: -0.2,
        textTransform: "uppercase",
      },
      title: {
        fontSize: 30,
        lineHeight: 34,
        fontWeight: "700",
        letterSpacing: 0,
      },
      section: {
        fontSize: 23,
        lineHeight: 27,
        fontWeight: "700",
        letterSpacing: 0.2,
        textTransform: "uppercase",
      },
      body: { fontSize: 15, lineHeight: 22, fontWeight: "500" },
      control: { fontSize: 14, lineHeight: 20, fontWeight: "500" },
      label: { fontSize: 13, lineHeight: 18, fontWeight: "600" },
    },
    borders: { width: 2, strongWidth: 4 },
    radii: { sm: 3, md: 4, lg: 4, xl: 6 },
    shadows: { sm: noShadow, md: noShadow },
    regions: { menu: steelFrame, topBar: steelFrame },
    // Heavy parts that move once and stop.
    motion: {
      duration: { instant: 70, fast: 130, normal: 220, slow: 280 },
      easing: {
        standard: [0.3, 0, 0.1, 1],
        enter: [0.1, 0.9, 0.2, 1],
        exit: [0.5, 0, 0.9, 0.6],
      },
      spring: { stiffness: 420, damping: 36, mass: 1 },
      scale: { press: 0.96, popover: 0.95, dialog: 0.95 },
      distance: { slide: 12, toast: 24 },
    },
    components: ({ colors }) => {
      const plate = {
        borderColor: colors.borderStrong,
        borderTopWidth: 6,
      };
      return combine(
        fields({
          box: {},
          disabled: { backgroundColor: colors.surfaceSubtle },
        }),
        buttons(
          { outline: { backgroundColor: "transparent" } },
          { ...stencil, fontSize: 18, lineHeight: 22 },
        ),
        {
          AiChatPanel: {
            root: { borderColor: colors.borderStrong },
            header: { backgroundColor: steel },
            title: { color: "#F6F3ED" },
            description: { color: "#C9C6BF" },
          },
          AppShell: {
            sidebarExpanded: { width: 272 },
            title: { ...stencil, fontSize: 18, lineHeight: 22 },
          },
          Badge: {
            root: { borderRadius: 2, borderWidth: 0 },
            neutral: { backgroundColor: colors.textMuted },
            accent: { backgroundColor: colors.accentText },
            success: { backgroundColor: colors.successText },
            warning: { backgroundColor: colors.warningText },
            danger: { backgroundColor: colors.dangerText },
            dot: { backgroundColor: "#FFFFFF", borderRadius: 0 },
            label: { ...stencil, color: "#FFFFFF", fontSize: 15 },
          },
          Card: { default: plate },
          FilterPills: {
            root: { gap: 6 },
            pill: { borderColor: colors.border, borderRadius: 4 },
            pillSelected: { backgroundColor: steel, borderColor: steel },
            labelSelected: { color: "#FFFFFF" },
            countSelected: { color: "#FFFFFF" },
          },
          RecordTable: {
            surface: { borderColor: colors.borderStrong },
            headerRow: { backgroundColor: steel, borderRadius: 0 },
            headerText: { ...stencil, color: "#F6F3ED", fontSize: 16 },
            card: { borderColor: colors.borderStrong },
            cardTitle: { fontWeight: "700" },
          },
          SegmentedControl: {
            root: { borderColor: colors.borderStrong },
            indicator: { backgroundColor: steel, borderColor: steel },
            labelSelected: { color: "#FFFFFF" },
          },
          Accordion: {
            title: { ...stencil, fontSize: 19, lineHeight: 23 },
            itemOpen: { backgroundColor: colors.surfaceSubtle },
          },
          SideMenu: {
            itemLabel: {
              ...stencil,
              fontSize: 18,
              fontWeight: "600",
              lineHeight: 22,
            },
            itemActive: { backgroundColor: colors.accent },
            itemLabelActive: { color: colors.onAccent, fontWeight: "700" },
          },
          SideMenuBrand: {
            name: { fontFamily: "heading", fontSize: 24, lineHeight: 26 },
          },
          Switch: { track: { borderRadius: 4 }, knob: { borderRadius: 2 } },
          Tabs: { label: { ...stencil, fontSize: 18, lineHeight: 22 } },
        },
      );
    },
  },
};
