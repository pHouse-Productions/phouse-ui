import { getShadowStyle } from "@phouse/ui/theme/shadowStyle";
import { createShadow, noShadow } from "@phouse/ui/tokens/shadows";
import { buttons, combine, fields, overlays, panels } from "./parts";
import type { Skin } from "./skin";

const fill = "#E4E4EA";
const lift = getShadowStyle(
  createShadow({ color: "#000000", opacity: 0.14, y: 3, blur: 10 }),
);
const bare = { borderWidth: 0 } as const;

/**
 * No outlines anywhere: white groups and grey fills on a cool canvas. It keeps
 * the system font, which is San Francisco on Apple devices.
 */
export const cupertinoSoft: Skin = {
  label: "Cupertino Soft",
  description: "Borderless white groups, grey fills, pills and system type.",
  base: "executiveLight",
  feel: { radius: "soft", density: "spacious", borderWeight: "hairline" },
  look: {
    colors: {
      canvas: "#F2F2F7",
      surface: "#FFFFFF",
      surfaceRaised: "#FFFFFF",
      surfaceSubtle: "#EFEFF4",
      surfaceHover: "#E9E9EF",
      surfacePressed: "#DDDDE4",
      border: "#E5E5EA",
      borderStrong: "#C7C7CC",
      controlBorder: "#85858B",
      text: "#1C1C1E",
      textMuted: "#4A4A4F",
      textSubtle: "#5F5F65",
      accent: "#0067DE",
      success: "#248A3D",
    },
    typography: {
      display: {
        fontSize: 36,
        lineHeight: 42,
        fontWeight: "700",
        letterSpacing: -0.8,
      },
      title: { fontSize: 24, lineHeight: 30, fontWeight: "700" },
      section: { fontSize: 19, lineHeight: 25, letterSpacing: -0.3 },
      body: { fontSize: 17, lineHeight: 24, letterSpacing: -0.2 },
      control: { fontSize: 16, lineHeight: 22, letterSpacing: -0.2 },
      label: { fontSize: 15, lineHeight: 20, letterSpacing: -0.1 },
      caption: { fontSize: 13, lineHeight: 18, letterSpacing: 0 },
    },
    density: "spacious",
    radii: { sm: 8, md: 14, lg: 20, xl: 28 },
    shadows: { sm: noShadow },
    // One long, silky ease for everything.
    motion: {
      duration: { instant: 100, fast: 200, normal: 360, slow: 480 },
      easing: {
        standard: [0.32, 0.72, 0, 1],
        enter: [0.32, 0.72, 0, 1],
        exit: [0.32, 0, 0.67, 0],
      },
      spring: { stiffness: 320, damping: 32, mass: 1 },
      scale: { press: 0.97, popover: 0.92, dialog: 0.94 },
      distance: { slide: 10, toast: 40 },
    },
    components: ({ colors, radii }) =>
      combine(
        panels(bare),
        overlays(bare),
        fields({
          box: { ...bare, backgroundColor: fill },
          focused: { boxShadow: `0px 0px 0px 2px ${colors.focusRing}` },
          invalid: { boxShadow: `0px 0px 0px 2px ${colors.danger}` },
          disabled: { backgroundColor: colors.surfaceSubtle },
          label: { paddingLeft: 4 },
        }),
        buttons({
          root: { ...bare, borderRadius: radii.full },
          primary: lift,
          danger: lift,
          secondary: { backgroundColor: colors.surfacePressed },
          outline: { backgroundColor: fill },
          disabled: getShadowStyle(noShadow),
        }),
        {
          AppShell: {
            sidebarExpanded: { width: 272 },
            sidebar: { backgroundColor: colors.canvas, borderRightWidth: 0 },
            topBar: { backgroundColor: colors.canvas, borderBottomWidth: 0 },
          },
          Badge: {
            root: { ...bare, borderRadius: radii.full, paddingHorizontal: 10 },
          },
          Checkbox: {
            box: { borderRadius: radii.full, height: 22, width: 22 },
          },
          FilterBar: { chip: bare },
          FilterPills: {
            pill: { ...bare, backgroundColor: fill },
            pillSelected: { backgroundColor: colors.accent },
            labelSelected: { color: colors.onAccent },
            count: { color: colors.textMuted },
            countSelected: { color: colors.onAccent },
          },
          RecordTable: { card: bare, headerText: { color: colors.textMuted } },
          SegmentedControl: {
            root: {
              ...bare,
              backgroundColor: fill,
              borderRadius: radii.full,
            },
            indicator: { ...bare, ...lift, borderRadius: radii.full },
            segment: { borderRadius: radii.full },
            labelSelected: { fontWeight: "600" },
          },
          Accordion: { chevron: { color: colors.textSubtle } },
          SideMenu: {
            sectionTitle: {
              fontSize: 13,
              letterSpacing: 0,
              textTransform: "none",
            },
            footer: { borderTopWidth: 0 },
            itemActive: { backgroundColor: colors.accent },
            itemLabelActive: { color: colors.onAccent, fontWeight: "600" },
          },
          Switch: {
            track: { height: 31, padding: 2, width: 51 },
            trackOn: { backgroundColor: colors.success },
            knob: {
              ...lift,
              backgroundColor: "#FFFFFF",
              height: 27,
              width: 27,
            },
          },
          Tabs: {
            root: { borderBottomWidth: 0 },
            tab: {
              borderBottomWidth: 0,
              borderRadius: radii.full,
              paddingHorizontal: 18,
            },
            tabSelected: { backgroundColor: fill },
          },
        },
      ),
  },
};
