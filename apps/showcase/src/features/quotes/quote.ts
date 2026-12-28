import type { RecordFormField } from "@phouse/ui";
import { z } from "zod";

export const QuoteSchema = z.object({
  site: z.string(),
  billing: z.enum(["card", "po"]),
  poNumber: z.string().min(3, "Use at least 3 characters").optional(),
  deposit: z.number().int().nonnegative("Enter $0 or more"),
  lines: z
    .array(
      z.object({
        text: z.string().min(2, "Say what it is for"),
        amount: z.number().int().positive("Enter more than $0"),
      }),
    )
    .min(1),
});
export type QuoteInput = z.input<typeof QuoteSchema>;

/** Settings that arrive later, as from a server. */
export const quoteDefaults: Partial<QuoteInput> = { deposit: 25000 };

const siteOptions = [
  { value: "harbor", label: "Harbor Point" },
  { value: "alder", label: "Alder Yard Depot" },
];

export const getQuoteFields = ({
  sites,
  loadSites,
}: {
  sites: "failed" | "loading" | "ready";
  loadSites: () => void;
}): RecordFormField<keyof QuoteInput, QuoteInput>[] => [
  {
    name: "site",
    label: "Site",
    type: "select",
    options: sites === "ready" ? siteOptions : [],
    loading: sites === "loading",
    optionsError: sites === "failed" ? "The sites did not load." : null,
    onRetryOptions: loadSites,
    disabledOnEdit: true,
    note: (_values, mode) =>
      mode === "edit"
        ? "The site cannot change after the first save."
        : undefined,
  },
  {
    name: "billing",
    label: "Billing",
    type: "select",
    options: [
      { value: "card", label: "Card" },
      { value: "po", label: "Purchase order" },
    ],
  },
  {
    name: "poNumber",
    label: "PO number",
    type: "text",
    after: "billing",
    when: ({ billing }) => billing === "po",
  },
  {
    name: "deposit",
    label: "Deposit",
    kind: "money",
    note: "Due when they sign.",
  },
  {
    name: "lines",
    label: "Line items",
    kind: "rows",
    rowLabel: "Line",
    minRows: 1,
    reorderable: true,
    fullWidth: true,
    fields: [
      { name: "text", label: "Description", type: "text" },
      { name: "amount", label: "Amount", kind: "money" },
    ],
  },
];
