import type { SideMenuSection } from "@phouse/ui";
import CalendarRange from "lucide-react-native/icons/calendar-range";
import ChartLine from "lucide-react-native/icons/chart-line";
import ClipboardList from "lucide-react-native/icons/clipboard-list";
import Command from "lucide-react-native/icons/command";
import KeyRound from "lucide-react-native/icons/key-round";
import Keyboard from "lucide-react-native/icons/keyboard";
import Layers from "lucide-react-native/icons/layers";
import LayoutDashboard from "lucide-react-native/icons/layout-dashboard";
import MousePointerClick from "lucide-react-native/icons/mouse-pointer-click";
import Palette from "lucide-react-native/icons/palette";
import PanelLeft from "lucide-react-native/icons/panel-left";
import PanelRight from "lucide-react-native/icons/panel-right";
import ListFilter from "lucide-react-native/icons/list-filter";
import Scale from "lucide-react-native/icons/scale";
import Sparkles from "lucide-react-native/icons/sparkles";
import Table2 from "lucide-react-native/icons/table-2";
import TextCursorInput from "lucide-react-native/icons/text-cursor-input";
import Workflow from "lucide-react-native/icons/workflow";

/** Each item's id is its route. */
const route = (
  path: string,
  label: string,
  icon: SideMenuSection["items"][number]["icon"],
) => ({ id: path, href: path, label, icon });

export const navigation: readonly SideMenuSection[] = [
  {
    title: "Overview",
    items: [
      route("/", "Real Screen Preview", LayoutDashboard),
      route("/data", "Data & Tables", Table2),
      route("/materials", "Compact Tables", ListFilter),
    ],
  },
  {
    title: "Workflows",
    items: [
      route("/workflows", "Workflows & AI", Workflow),
      route("/app-kit", "App Kit & Pickers", CalendarRange),
      route("/ledger", "Ledger & Reports", Scale),
      route("/account", "Auth, Files & MCP", KeyRound),
      route("/keyboard", "Keyboard & Responsive", Keyboard),
    ],
  },
  {
    title: "Foundations",
    collapsible: true,
    items: [
      route("/tokens", "Tokens & Themes", Palette),
      route("/motion", "Motion & Collapse", Sparkles),
      route("/headless", "Headless & Slots", Layers),
    ],
  },
  {
    title: "Components",
    collapsible: true,
    items: [
      route("/navigation", "Navigation & Side Menu", PanelLeft),
      route("/buttons", "Buttons & Badges", MousePointerClick),
      route("/commands", "Commands & Markdown", Command),
      route("/charts", "Charts & Avatars", ChartLine),
      route("/inputs", "Inputs & Controls", TextCursorInput),
      route("/overlays", "Overlays & Feedback", PanelRight),
      route("/forms", "Forms", ClipboardList),
    ],
  },
];
