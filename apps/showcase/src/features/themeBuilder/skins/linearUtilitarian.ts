import { noShadow } from "@phouse/ui/tokens/shadows";
import { fontFaces } from "../../../config/fontFaces";
import type { Skin } from "./skin";

/** Quiet and precise: small type, razor hairlines and one cobalt accent. */
export const linearUtilitarian: Skin = {
  label: "Linear Utilitarian",
  description: "Small, tight type, razor hairlines and crisp cobalt.",
  base: "executiveLight",
  feel: { radius: "standard", density: "compact", borderWeight: "hairline" },
  look: {
    colors: {
      canvas: "#FAFBFC",
      surface: "#FFFFFF",
      surfaceRaised: "#FFFFFF",
      surfaceSubtle: "#F4F5F8",
      surfaceHover: "#EFF1F5",
      surfacePressed: "#E6E9EF",
      border: "#E6E8ED",
      borderStrong: "#D3D7DF",
      controlBorder: "#858D9B",
      text: "#15171C",
      textMuted: "#4B5160",
      textSubtle: "#636A79",
      accent: "#2F4FE0",
    },
    fonts: { sans: fontFaces.jakarta, mono: fontFaces.jetbrains },
    typography: {
      display: { fontSize: 24, lineHeight: 30, letterSpacing: -0.7 },
      title: { fontSize: 18, lineHeight: 24, letterSpacing: -0.5 },
      section: { fontSize: 14, lineHeight: 20, letterSpacing: -0.1 },
      body: { fontSize: 14, lineHeight: 21 },
      control: { fontSize: 13, lineHeight: 18 },
      label: { fontSize: 13, lineHeight: 18 },
      caption: { fontSize: 12, lineHeight: 16 },
    },
    density: "compact",
    radii: { sm: 4, md: 6, lg: 8, xl: 12 },
    shadows: { sm: noShadow, md: noShadow },
    // Over before you notice it.
    motion: {
      duration: { instant: 50, fast: 90, normal: 130, slow: 180 },
      easing: {
        standard: [0.25, 0.1, 0.25, 1],
        enter: [0.16, 1, 0.3, 1],
        exit: [0.4, 0, 1, 1],
      },
      spring: { stiffness: 700, damping: 52, mass: 1 },
      scale: { press: 0.985, popover: 0.98, dialog: 0.985 },
      distance: { slide: 4, toast: 8 },
    },
    components: ({ colors, radii }) => ({
      AppShell: {
        sidebar: { backgroundColor: colors.canvas },
        topBar: { backgroundColor: colors.canvas },
      },
      Badge: {
        root: {
          backgroundColor: colors.surface,
          borderColor: colors.border,
          borderRadius: radii.full,
          borderWidth: 1,
        },
        label: { color: colors.textMuted },
      },
      RecordTable: {
        headerRow: { backgroundColor: colors.canvas },
        footer: { backgroundColor: colors.canvas },
        headerText: { color: colors.textSubtle },
      },
      Accordion: { title: { fontWeight: "500" } },
      SideMenu: {
        sectionTitle: { letterSpacing: 0, textTransform: "none" },
        itemActive: { backgroundColor: colors.surfacePressed },
        itemLabelActive: { color: colors.text, fontWeight: "600" },
      },
    }),
  },
};
