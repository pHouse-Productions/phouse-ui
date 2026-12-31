import type {
  FilterFacet,
  OptionFacet,
  RecordFormField,
  StatusTone,
} from "@phouse/ui";
import CalendarDays from "lucide-react-native/icons/calendar-days";
import CircleDot from "lucide-react-native/icons/circle-dot";
import HardHat from "lucide-react-native/icons/hard-hat";
import MapPin from "lucide-react-native/icons/map-pin";
import UserRound from "lucide-react-native/icons/user-round";
import { z } from "zod";
import { formatCurrency, formatDate } from "../../lib/format";
import { searchCrew } from "../people/people";

export const JobStatusSchema = z.enum([
  "scheduled",
  "active",
  "waiting",
  "done",
]);
export type JobStatus = z.infer<typeof JobStatusSchema>;
export const CrewSchema = z.enum(["mechanical", "electrical", "facilities"]);
export type Crew = z.infer<typeof CrewSchema>;

export const JobEditSchema = z.object({
  title: z.string().min(4, "Describe the job in at least 4 characters"),
  contact: z.email(),
  crew: CrewSchema,
  status: JobStatusSchema,
  quote: z.number().positive("Enter an amount above $0"),
  due: z.iso.date("Use the format YYYY-MM-DD"),
  urgent: z.boolean(),
  notes: z
    .string()
    .max(400, "Keep notes under 400 characters")
    .meta({ markdown: true })
    .optional(),
});
export type JobEdit = z.output<typeof JobEditSchema>;

export type JobEvent = {
  id: string;
  title: string;
  description?: string;
  time: string;
  tone?: StatusTone;
};
export type Job = JobEdit & {
  id: string;
  site: string;
  /** Who runs the job on site. */
  leadId: string;
  activity: readonly JobEvent[];
};

export const statusDisplay: Record<
  JobStatus,
  { label: string; tone: StatusTone }
> = {
  scheduled: { label: "Scheduled", tone: "neutral" },
  active: { label: "Active", tone: "accent" },
  waiting: { label: "Waiting on parts", tone: "warning" },
  done: { label: "Done", tone: "success" },
};
export const crewNames: Record<Crew, string> = {
  mechanical: "Mechanical A",
  electrical: "Electrical B",
  facilities: "Facilities",
};

const statusOptions = JobStatusSchema.options.map((value) => ({
  value,
  label: statusDisplay[value].label,
}));
const crewOptions = CrewSchema.options.map((value) => ({
  value,
  label: crewNames[value],
}));

export const sites = [
  "Alder Yard Depot",
  "Harbor Point Tower",
  "Mill Row Clinic",
  "Northgate School",
  "Cedar Street Library",
  "Eastbank Cold Storage",
  "Foundry Lofts",
  "Lakeview Arena",
  "Old Mint Offices",
  "Quarry Road Works",
] as const;

export const jobFacets: OptionFacet<Job>[] = [
  {
    key: "status",
    label: "Status",
    icon: CircleDot,
    options: statusOptions,
    multiple: true,
    value: (job) => job.status,
  },
  {
    key: "crew",
    label: "Crew",
    icon: HardHat,
    options: crewOptions,
    value: (job) => job.crew,
  },
  {
    key: "site",
    label: "Site",
    icon: MapPin,
    options: sites.map((site) => ({ value: site, label: site })),
    multiple: true,
    selectAll: true,
    value: (job) => job.site,
  },
];

export const jobFields: RecordFormField<keyof JobEdit>[] = [
  { name: "title", label: "Job", type: "text", required: true },
  { name: "contact", label: "Site contact", type: "email", required: true },
  {
    name: "crew",
    label: "Crew",
    type: "select",
    options: crewOptions,
    required: true,
  },
  {
    name: "status",
    label: "Status",
    type: "select",
    options: statusOptions,
    required: true,
  },
  {
    name: "quote",
    label: "Quote",
    type: "number",
    prefix: "$",
    required: true,
  },
  {
    name: "due",
    label: "Due date",
    type: "text",
    placeholder: "YYYY-MM-DD",
    required: true,
  },
  { name: "urgent", label: "Urgent", type: "switch" },
  // The schema says this is Markdown, so it needs no type.
  { name: "notes", label: "Notes", rows: 3 },
];

/** The fictional company's "today", so overdue jobs stay the same. */
export const today = "2026-03-16";

/** Every filter above the jobs: fixed lists, people from a server, and days. */
export const jobFilters: FilterFacet<Job>[] = [
  ...jobFacets,
  {
    key: "lead",
    label: "Lead",
    icon: UserRound,
    type: "async",
    searchFn: searchCrew,
    multiple: true,
    value: (job) => job.leadId,
  },
  {
    key: "due",
    label: "Due",
    icon: CalendarDays,
    type: "dateRange",
    value: (job) => job.due,
    today,
  },
];

export const Job = {
  isOverdue: (job: Job): boolean => job.status !== "done" && job.due < today,

  /** The job with new values and a line in its history for what changed. */
  change: (job: Job, edit: Partial<JobEdit>, by = "You"): Job => {
    const next = { ...job, ...edit };
    const changes = [
      next.quote !== job.quote && `Quote ${formatCurrency(next.quote)}`,
      next.due !== job.due && `Due ${formatDate(next.due)}`,
      next.crew !== job.crew && `Crew ${crewNames[next.crew]}`,
      next.status !== job.status &&
        `Status ${statusDisplay[next.status].label}`,
      next.urgent !== job.urgent &&
        (next.urgent ? "Marked urgent" : "No longer urgent"),
    ].filter((change) => change !== false);
    return {
      ...next,
      activity: [
        {
          id: `${job.id}-${job.activity.length + 1}`,
          title: `${by} updated the job`,
          description: changes.join(", ") || "Details only",
          time: "Just now",
          tone: "accent",
        },
        ...job.activity,
      ],
    };
  },
};
