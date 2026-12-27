import type { RecordFormField } from "@phouse/ui";
import { z } from "zod";

export const CrewSchema = z.object({
  crewName: z.string().min(2, "Use at least 2 characters"),
  leadEmail: z.email(),
  trade: z.enum(["electrical", "mechanical", "finishes"]),
  headcount: z
    .number()
    .int("Use a whole number")
    .min(1, "A crew needs at least one person")
    .max(40, "Split crews larger than 40"),
  onCall: z.boolean(),
  notes: z.string().max(200, "Keep notes under 200 characters").optional(),
});

export const crewFields: RecordFormField<keyof z.input<typeof CrewSchema>>[] = [
  {
    name: "crewName",
    label: "Crew name",
    type: "text",
    placeholder: "Electrical C",
    required: true,
  },
  {
    name: "leadEmail",
    label: "Lead email",
    type: "email",
    placeholder: "crew@example.com",
    required: true,
  },
  {
    name: "trade",
    label: "Trade",
    type: "select",
    placeholder: "Choose a trade",
    required: true,
    options: [
      { value: "electrical", label: "Electrical" },
      { value: "mechanical", label: "Mechanical" },
      { value: "finishes", label: "Finishes" },
    ],
  },
  {
    name: "headcount",
    label: "Headcount",
    type: "number",
    placeholder: "6",
    required: true,
  },
  {
    name: "onCall",
    label: "Available on call",
    type: "switch",
    helperText: "Include this crew in after-hours dispatch.",
  },
  {
    name: "notes",
    label: "Notes",
    type: "textarea",
    placeholder: "Certifications or equipment",
    rows: 3,
  },
];
