import {
  Badge,
  type FilterFacet,
  type RecordColumn,
  type StatusTone,
} from "@phouse/ui";
import AlarmClock from "lucide-react-native/icons/alarm-clock";
import Building2 from "lucide-react-native/icons/building-2";
import CalendarDays from "lucide-react-native/icons/calendar-days";
import CircleDot from "lucide-react-native/icons/circle-dot";
import Layers from "lucide-react-native/icons/layers";
import MapPin from "lucide-react-native/icons/map-pin";
import Ruler from "lucide-react-native/icons/ruler";
import Tag from "lucide-react-native/icons/tag";
import Truck from "lucide-react-native/icons/truck";
import UserRound from "lucide-react-native/icons/user-round";
import { formatCurrency } from "../../lib/format";

const statuses = {
  stocked: { label: "In stock", tone: "success" },
  low: { label: "Running low", tone: "warning" },
  ordered: { label: "On order", tone: "accent" },
  out: { label: "Out of stock", tone: "danger" },
} as const satisfies Record<string, { label: string; tone: StatusTone }>;
type Status = keyof typeof statuses;

export type Material = {
  code: string;
  name: string;
  unit: string;
  hours: number;
  cost: number;
  status: Status;
  trade: string;
  supplier: string;
  site: string;
  floor: string;
  buyer: string;
  size: string;
  needed: string;
  late: boolean;
};

const make = (
  code: string,
  name: string,
  unit: string,
  hours: number,
  cost: number,
  status: Status,
  trade: string,
  site: string,
  late = false,
): Material => ({
  code,
  name,
  unit,
  hours,
  cost,
  status,
  trade,
  site,
  late,
  supplier: trade === "Electrical" ? "Tidewater Electric" : "Bayline Supply",
  floor: hours > 4 ? "Upper" : "Ground",
  buyer: hours % 2 === 0 ? "Dana Okafor" : "Luis Romero",
  size: cost > 200 ? "Large" : "Small",
  needed: `2026-04-${String(10 + hours).padStart(2, "0")}`,
});

export const materials: readonly Material[] = [
  make("C-10", "Copper pipe, 22 mm", "m", 6, 18, "stocked", "Plumbing", "East"),
  make("C-14", "Isolation valve", "ea", 1, 42, "low", "Plumbing", "East"),
  make(
    "E-02",
    "Cable tray, 300 mm",
    "m",
    8,
    64,
    "ordered",
    "Electrical",
    "West",
  ),
  make(
    "E-07",
    "Main switchboard",
    "ea",
    12,
    8400,
    "out",
    "Electrical",
    "West",
    true,
  ),
  make("E-11", "Emergency light", "ea", 2, 96, "stocked", "Electrical", "East"),
  make(
    "M-03",
    "Air handling unit",
    "ea",
    16,
    12900,
    "ordered",
    "Mechanical",
    "West",
    true,
  ),
  make("M-09", "Duct insulation", "m²", 4, 27, "stocked", "Mechanical", "East"),
];

const list = (
  key: "trade" | "supplier" | "site" | "floor" | "buyer" | "size",
  label: string,
  icon: FilterFacet<Material>["icon"],
): FilterFacet<Material> => ({
  key,
  label,
  icon,
  multiple: true,
  options: [...new Set(materials.map((material) => material[key]))].map(
    (value) => ({ value, label: value }),
  ),
  value: (material) => material[key],
});

/** Ten filters, as a busy office list has them. */
export const materialFacets: FilterFacet<Material>[] = [
  {
    key: "status",
    label: "Status",
    icon: CircleDot,
    pinned: true,
    multiple: true,
    options: Object.entries(statuses).map(([value, { label }]) => ({
      value,
      label,
    })),
    value: (material) => material.status,
  },
  {
    kind: "toggle",
    key: "late",
    label: "Late only",
    icon: AlarmClock,
    value: (material) => material.late,
  },
  list("trade", "Trade", Layers),
  list("supplier", "Supplier", Truck),
  list("site", "Site", MapPin),
  list("floor", "Floor", Building2),
  list("buyer", "Buyer", UserRound),
  list("size", "Order size", Tag),
  {
    key: "unit",
    label: "Unit",
    icon: Ruler,
    defaultValue: "all",
    options: [
      { value: "all", label: "All units" },
      ...["m", "ea", "m²"].map((value) => ({ value, label: value })),
    ],
    value: (material) => [material.unit, "all"],
  },
  {
    key: "needed",
    label: "Needed by",
    icon: CalendarDays,
    type: "dateRange",
    value: (material) => material.needed,
  },
];

export const materialColumns: RecordColumn<Material>[] = [
  {
    key: "code",
    header: "Code",
    minWidth: 64,
    flex: 0.4,
    emphasis: "muted",
    value: (material) => material.code,
    mobileLabel: "",
    mobile: "subtitle",
  },
  {
    key: "name",
    header: "Material",
    flex: 2,
    emphasis: "strong",
    value: (material) => material.name,
    mobile: "title",
  },
  {
    key: "status",
    header: "Status",
    value: (material) => statuses[material.status].label,
    render: ({ status }) => (
      <Badge variant="dot" tone={statuses[status].tone}>
        {statuses[status].label}
      </Badge>
    ),
    mobile: "status",
  },
  {
    key: "unit",
    header: "Unit",
    minWidth: 72,
    flex: 0.4,
    value: (material) => material.unit,
    mobile: "meta",
  },
  {
    key: "hours",
    header: "Hours",
    type: "number",
    minWidth: 84,
    flex: 0.4,
    value: (material) => material.hours,
    mobile: "meta",
  },
  {
    key: "cost",
    header: "Unit cost",
    type: "number",
    kind: "money",
    value: (material) => material.cost,
    format: (material) => formatCurrency(material.cost),
    mobile: "value",
  },
];
