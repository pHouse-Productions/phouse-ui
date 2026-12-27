import type { FilterFacet, RecordFormField, StatusTone } from "@phouse/ui";
import CalendarDays from "lucide-react-native/icons/calendar-days";
import CircleDot from "lucide-react-native/icons/circle-dot";
import MapPin from "lucide-react-native/icons/map-pin";
import { z } from "zod";
import { formatDate } from "../../lib/format";

export const RequestStatusSchema = z.enum([
  "review",
  "approved",
  "hold",
  "declined",
]);
export type RequestStatus = z.infer<typeof RequestStatusSchema>;

export const RequestSchema = z.object({
  id: z.string(),
  title: z.string(),
  site: z.string(),
  vendor: z.string(),
  amount: z.number(),
  neededBy: z.iso.date(),
  status: RequestStatusSchema,
  approver: z.email(),
  urgent: z.boolean(),
  reason: z.string(),
});
export type Request = z.infer<typeof RequestSchema>;

export const NewRequestSchema = z.object({
  title: z
    .string()
    .min(4, "Describe the request in at least 4 characters")
    .max(80, "Keep the title under 80 characters"),
  site: z.string(),
  amount: z
    .number()
    .positive("Enter an amount above $0")
    .max(250_000, "Requests above $250,000 need a contract"),
  neededBy: z.iso.date("Use the format YYYY-MM-DD"),
  approver: z.email(),
  urgent: z.boolean(),
});
export type NewRequest = z.infer<typeof NewRequestSchema>;

export const statusDisplay: Record<
  RequestStatus,
  { label: string; tone: StatusTone }
> = {
  review: { label: "In review", tone: "accent" },
  approved: { label: "Approved", tone: "success" },
  hold: { label: "On hold", tone: "warning" },
  declined: { label: "Declined", tone: "danger" },
};

export const sites = [
  {
    value: "Harbor Point Tower",
    label: "Harbor Point Tower",
    description: "Core and shell, 18 floors",
    meta: "HPT",
  },
  {
    value: "Alder Yard Depot",
    label: "Alder Yard Depot",
    description: "Fleet garage retrofit",
    meta: "AYD",
  },
  {
    value: "Mill Row Clinic",
    label: "Mill Row Clinic",
    description: "Interior fit-out, phase 2",
    meta: "MRC",
  },
  {
    value: "Northgate School",
    label: "Northgate School",
    description: "Roof and envelope repair",
    meta: "NGS",
  },
];

export const newRequestFields: RecordFormField<keyof NewRequest>[] = [
  {
    name: "title",
    label: "Request",
    type: "text",
    placeholder: "Temporary power for level 4",
    required: true,
  },
  {
    name: "site",
    label: "Site",
    type: "select",
    options: sites,
    placeholder: "Choose a site",
    searchable: true,
    required: true,
  },
  {
    name: "amount",
    label: "Amount",
    type: "number",
    prefix: "$",
    placeholder: "0",
    required: true,
  },
  {
    name: "neededBy",
    label: "Needed by",
    type: "text",
    placeholder: "YYYY-MM-DD",
    required: true,
  },
  {
    name: "approver",
    label: "Approver email",
    type: "email",
    placeholder: "approvals@example.com",
    required: true,
  },
  {
    name: "urgent",
    label: "Mark as urgent",
    type: "switch",
    helperText: "Moves the request to the top of the approver's queue.",
  },
];

/** The fictional portfolio's "today", so overdue figures stay the same. */
export const reportingDate = "2026-03-16";

export const requestFacets: FilterFacet<Request>[] = [
  {
    key: "status",
    label: "Status",
    icon: CircleDot,
    options: RequestStatusSchema.options.map((value) => ({
      value,
      label: statusDisplay[value].label,
    })),
    multiple: true,
    value: (request) => request.status,
  },
  {
    key: "site",
    label: "Site",
    icon: MapPin,
    options: sites.map(({ value, label }) => ({ value, label })),
    multiple: true,
    value: (request) => request.site,
  },
  {
    key: "neededBy",
    label: "Needed by",
    icon: CalendarDays,
    type: "dateRange",
    value: (request) => request.neededBy,
    today: reportingDate,
  },
];

export const Request = {
  create: (values: NewRequest, sequence: number): Request => ({
    ...values,
    id: `PR-${sequence}`,
    vendor: "Not assigned",
    status: "review",
    reason: "Submitted from the showcase. Details to follow.",
  }),

  isOverdue: (request: Request): boolean =>
    (request.status === "review" || request.status === "hold") &&
    request.neededBy < reportingDate,

  summarize: (requests: readonly Request[]) => {
    const withStatus = (...statuses: RequestStatus[]) =>
      requests.filter(({ status }) => statuses.includes(status));
    const total = (items: readonly Request[]) =>
      items.reduce((sum, { amount }) => sum + amount, 0);
    const open = withStatus("review", "hold");
    const approved = withStatus("approved");
    const nextDue = open
      .map(({ neededBy }) => neededBy)
      .filter((date) => date >= reportingDate)
      .sort()[0];
    return {
      openCount: open.length,
      openValue: total(open),
      reviewCount: withStatus("review").length,
      urgentCount: open.filter(({ urgent }) => urgent).length,
      approvedCount: approved.length,
      approvedValue: total(approved),
      overdueCount: requests.filter(Request.isOverdue).length,
      nextDue: nextDue ? formatDate(nextDue) : "None",
    };
  },
};
