import type { FilterFacet, RecordFormField, StatusTone } from "@phouse/ui";
import CalendarDays from "lucide-react-native/icons/calendar-days";
import CircleDot from "lucide-react-native/icons/circle-dot";
import MapPin from "lucide-react-native/icons/map-pin";
import { z } from "zod";
import { sites, today } from "../jobs/job";

export { today };

export const VisitStatusSchema = z.enum([
  "requested",
  "confirmed",
  "completed",
  "cancelled",
]);
export type VisitStatus = z.infer<typeof VisitStatusSchema>;

/** When a visit happens. The one form in the visit panel. */
export const VisitTimeSchema = z.object({
  date: z.iso.date(),
  time: z.iso.time({ precision: -1 }),
  followUp: z.iso.date().nullable(),
});
export type VisitTime = z.output<typeof VisitTimeSchema>;

export type Visit = VisitTime & {
  id: string;
  purpose: string;
  site: string;
  /** Who runs the visit. */
  leadId: string;
  status: VisitStatus;
};

export const visitStatus: Record<
  VisitStatus,
  { label: string; tone: StatusTone }
> = {
  requested: { label: "Requested", tone: "warning" },
  confirmed: { label: "Confirmed", tone: "accent" },
  completed: { label: "Completed", tone: "success" },
  cancelled: { label: "Cancelled", tone: "neutral" },
};

export const visitFacets: FilterFacet<Visit>[] = [
  {
    key: "status",
    label: "Status",
    icon: CircleDot,
    options: VisitStatusSchema.options.map((value) => ({
      value,
      label: visitStatus[value].label,
    })),
    multiple: true,
    value: (visit) => visit.status,
  },
  {
    key: "site",
    label: "Site",
    icon: MapPin,
    options: sites.map((site) => ({ value: site, label: site })),
    multiple: true,
    selectAll: true,
    value: (visit) => visit.site,
  },
  {
    key: "date",
    label: "Date",
    icon: CalendarDays,
    type: "dateRange",
    value: (visit) => visit.date,
    today,
  },
];

export const visitTimeFields: RecordFormField<keyof VisitTime>[] = [
  {
    name: "date",
    label: "Date",
    type: "date",
    today,
    stepper: true,
    required: true,
  },
  {
    name: "time",
    label: "Arrival time",
    type: "time",
    min: "06:00",
    max: "20:00",
    required: true,
  },
  {
    name: "followUp",
    label: "Follow-up",
    type: "date",
    today,
    helperText: "Leave it empty if one visit is enough.",
  },
];
