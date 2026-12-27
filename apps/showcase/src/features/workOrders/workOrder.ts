import type { FilterFacet, StatusTone } from "@phouse/ui";
import CalendarDays from "lucide-react-native/icons/calendar-days";
import CircleDot from "lucide-react-native/icons/circle-dot";
import MapPin from "lucide-react-native/icons/map-pin";
import UserRound from "lucide-react-native/icons/user-round";
import { z } from "zod";
import { sites, today } from "../jobs/job";
import { crewPeople } from "../people/people";

export const WorkOrderStatusSchema = z.enum([
  "scheduled",
  "active",
  "waiting",
  "done",
]);
export type WorkOrderStatus = z.infer<typeof WorkOrderStatusSchema>;

export type WorkOrder = {
  id: string;
  task: string;
  site: string;
  leadId: string;
  crew: string;
  status: WorkOrderStatus;
  due: string;
  hours: number;
  estimate: number;
  notes: string;
};

export const workOrderStatus: Record<
  WorkOrderStatus,
  { label: string; tone: StatusTone }
> = {
  scheduled: { label: "Scheduled", tone: "neutral" },
  active: { label: "In progress", tone: "accent" },
  waiting: { label: "On hold", tone: "warning" },
  done: { label: "Done", tone: "success" },
};

export const WorkOrder = {
  isOverdue: ({ status, due }: WorkOrder): boolean =>
    status !== "done" && due < today,
};

export const workOrderFacets: FilterFacet<WorkOrder>[] = [
  {
    key: "status",
    label: "Status",
    icon: CircleDot,
    options: WorkOrderStatusSchema.options.map((value) => ({
      value,
      label: workOrderStatus[value].label,
    })),
    multiple: true,
    value: (order) => order.status,
  },
  {
    key: "site",
    label: "Site",
    icon: MapPin,
    options: sites.map((site) => ({ value: site, label: site })),
    multiple: true,
    value: (order) => order.site,
  },
  {
    key: "lead",
    label: "Lead",
    icon: UserRound,
    options: crewPeople,
    multiple: true,
    value: (order) => order.leadId,
  },
  {
    key: "due",
    label: "Due",
    icon: CalendarDays,
    type: "dateRange",
    value: (order) => order.due,
    today,
  },
];
