// @vitest-environment happy-dom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import Activity from "lucide-react-native/icons/activity";
import Building2 from "lucide-react-native/icons/building-2";
import Download from "lucide-react-native/icons/download";
import FolderKanban from "lucide-react-native/icons/folder-kanban";
import Link2 from "lucide-react-native/icons/link-2";
import Wallet from "lucide-react-native/icons/wallet";
import { act, useEffect, useState, type ReactNode } from "react";
import { View } from "react-native";
import { describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { z as z3 } from "zod3";
import { Input } from "../components/Input";
import { Text } from "../components/Text";
import { UIProvider } from "../theme/UIProvider";
import {
  getRole,
  getTestId,
  queryRole,
  queryTestId,
  wait,
} from "../testing/queries";
import { press, render, setWindowWidth, type } from "../testing/render";
import {
  bindEntityUi,
  createEntityUi,
  type EntitySource,
  type SourceState,
} from "./index";

// ---------------------------------------------------------------------------
// Local contract mirror matching the external defineEntity / defineNode shape
// (used to prove zero-cast structural compatibility for Zod 4 and Zod 3).
// ---------------------------------------------------------------------------

type Role = "staff" | "client";
type Viewer = { id: string; role: Role };
type Audience<V> = V extends { role: infer R } ? R : string;

type MirrorNodeDefinition<V, Ref extends string, Row = never> = {
  ref: Ref;
  title: string;
  path: `/${string}`;
  icon?: string;
  audience: readonly Audience<V>[];
  keywords?: readonly string[];
  record?: {
    heading: (row: Row) => string;
    path?: (row: Row) => `/${string}`;
    query?: string;
  };
};

const mirrorDefineNode = <V, const Ref extends string, Row = never>(
  definition: MirrorNodeDefinition<V, Ref, Row>,
): Readonly<MirrorNodeDefinition<V, Ref, Row>> => Object.freeze(definition);

type MirrorFormat =
  | {
      as:
        | "text"
        | "multiline"
        | "markdown"
        | "number"
        | "percent"
        | "date"
        | "datetime"
        | "email"
        | "url"
        | "boolean"
        | "color";
    }
  | { as: "money"; currency: string }
  | {
      as: "enum";
      labels: Readonly<Record<string, string>>;
      tones?: Readonly<
        Record<string, "neutral" | "accent" | "success" | "warning" | "danger">
      >;
    }
  | { as: "ref"; to: string; empty?: string }
  | { as: "custom"; id: string };

type MirrorFieldHint<V, Row> = {
  label: string;
  help?: string;
  placeholder?: string;
  format?: MirrorFormat;
  widget?:
    | "text"
    | "textarea"
    | "select"
    | "combobox"
    | "switch"
    | "date"
    | "money"
    | "number"
    | "custom";
  width?: "half" | "full";
  sortBy?: string;
  readOnly?: boolean | "on-edit";
  when?: (draft: Readonly<Record<string, unknown>>) => boolean;
  note?: (draft: Readonly<Record<string, unknown>>) => string | undefined;
  visible?: (viewer: V, row?: Row) => boolean;
};

type MirrorEntityDefinition<
  V,
  Ref extends string,
  R extends z.ZodObject,
  C extends z.ZodObject,
  U extends z.ZodObject,
  L extends z.ZodObject,
> = {
  ref: Ref;
  noun: { singular: string; plural: string };
  path: `/${string}`;
  icon?: string;
  keywords?: readonly string[];
  schemas: { row: R; create: C; update: U; list: L };
  key: {
    fields: readonly [
      keyof z.output<R> & string,
      ...(keyof z.output<R> & string)[],
    ];
    encode?: (row: z.output<R>) => string;
  };
  heading: (row: z.output<R>) => string;
  relationships?: readonly {
    key: string;
    title: string;
    to: string;
    foreignKey: string;
    onDelete: "cascade" | "set-null" | "restrict";
    filter: string;
    group?: string;
    visible?: (viewer: V, row: z.output<R>) => boolean;
    canCreate?: (viewer: V, row: z.output<R>) => boolean;
    count?: false;
  }[];
  access: {
    audience: readonly Audience<V>[];
    read?: (viewer: V, row: z.output<R>) => boolean;
    create: (viewer: V) => boolean;
    update: (
      viewer: V,
      row: z.output<R>,
      fields?: readonly string[],
    ) => boolean;
    remove: (viewer: V, row: z.output<R>) => boolean;
  };
  sync: {
    tier: "local" | "server-paged" | "on-demand";
    partition?: string;
    offline?: "queue" | "online";
    version: number;
  };
  ui: {
    fields: Readonly<
      Partial<
        Record<keyof z.output<R> & string, MirrorFieldHint<V, z.output<R>>>
      >
    >;
    computed?: Readonly<
      Record<
        string,
        {
          label: string;
          format?: MirrorFormat;
          value: (row: z.output<R>) => unknown;
        }
      >
    >;
    form?: {
      schema?: z.ZodType;
      fields?: Readonly<Record<string, MirrorFieldHint<V, z.output<R>>>>;
      toDraft?: (row: z.output<R>) => Record<string, unknown>;
      toInput?: (values: never) => Partial<z.input<C>>;
      defaults?: () => Record<string, unknown>;
      sections: readonly {
        title?: string;
        fields: readonly string[];
        collapsed?: boolean;
      }[];
    };
    table: {
      columns: readonly string[];
      hidden?: readonly string[];
      mobile: {
        title: string;
        subtitle?: string;
        badge?: string;
        value?: string;
        meta?: readonly string[];
      };
      search: readonly string[];
      facets?: readonly string[];
      sort: { key: string; direction: "asc" | "desc" };
      summary?: string;
    };
    detail?: {
      subtitle?: string;
      badge?: string;
      sections: readonly { title?: string; fields: readonly string[] }[];
    };
    copy?: { empty?: string; deleteWarning?: string };
  };
};

const mirrorDefineEntity = <
  V,
  const Ref extends string,
  R extends z.ZodObject,
  C extends z.ZodObject,
  U extends z.ZodObject,
  L extends z.ZodObject,
>(
  definition: MirrorEntityDefinition<V, Ref, R, C, U, L>,
) => {
  const { ref, noun, path, icon, keywords, key, heading, access } = definition;
  const keyOf =
    key.encode ?? ((row: z.output<R>) => String(row[key.fields[0]]));
  return Object.freeze({
    ...definition,
    ...mirrorDefineNode<V, Ref, z.output<R>>({
      ref,
      title: noun.plural[0]!.toUpperCase() + noun.plural.slice(1),
      path,
      icon,
      keywords,
      audience: access.audience,
      record: {
        heading,
        path: (row) => `${path}/${encodeURIComponent(keyOf(row))}` as const,
      },
    }),
    keyOf,
  });
};

// ---------------------------------------------------------------------------
// Fixture entities & nodes (domain-generic: Account, Expense, ResourceLink, Project, Ops)
// ---------------------------------------------------------------------------

const isStaff = (viewer: Viewer) => viewer.role === "staff";
const staffOnly = {
  audience: ["staff"],
  create: isStaff,
  update: isStaff,
  remove: isStaff,
} as const;

const AccountSchema = z.object({
  id: z.string(),
  name: z.string(),
  billingEmail: z.string().nullable(),
  defaultCurrency: z.enum(["USD", "CAD"]),
  notes: z.string().nullable(),
});
const AccountFormSchema = z.object({
  name: z.string().min(1),
  defaultCurrency: z.enum(["USD", "CAD"]),
  billingEmail: z.string().email().optional(),
  notes: z.string().optional(),
});
const CreateAccountSchema = z.object({
  name: z.string(),
  defaultCurrency: z.enum(["USD", "CAD"]),
  billingEmail: z.string().optional(),
  notes: z.string().optional(),
});
const UpdateAccountSchema = CreateAccountSchema.partial();
const ListAccountSchema = z.object({ ids: z.array(z.string()).optional() });

const AccountEntity = mirrorDefineEntity<
  Viewer,
  "account",
  typeof AccountSchema,
  typeof CreateAccountSchema,
  typeof UpdateAccountSchema,
  typeof ListAccountSchema
>({
  ref: "account",
  noun: { singular: "account", plural: "accounts" },
  path: "/accounts",
  icon: "building-2",
  schemas: {
    row: AccountSchema,
    create: CreateAccountSchema,
    update: UpdateAccountSchema,
    list: ListAccountSchema,
  },
  key: { fields: ["id"] },
  heading: ({ name }) => name,
  relationships: [
    {
      key: "projects",
      title: "Projects",
      to: "project",
      foreignKey: "accountId",
      filter: "accountIds",
      onDelete: "set-null",
    },
    {
      key: "expenses",
      title: "Expenses",
      to: "expense",
      group: "Money",
      foreignKey: "accountId",
      filter: "accountIds",
      onDelete: "set-null",
    },
  ],
  access: staffOnly,
  sync: { tier: "local", offline: "queue", version: 1 },
  ui: {
    fields: {
      name: { label: "Name", placeholder: "Acme Corp" },
      defaultCurrency: {
        label: "Default currency",
        format: { as: "enum", labels: { USD: "USD", CAD: "CAD" } },
      },
      billingEmail: { label: "Billing email", format: { as: "email" } },
      notes: { label: "Notes", width: "full", format: { as: "markdown" } },
    },
    form: {
      schema: AccountFormSchema,
      defaults: () => ({ defaultCurrency: "USD" }),
      sections: [
        { fields: ["name", "defaultCurrency"] },
        { title: "Billing", fields: ["billingEmail"] },
        { fields: ["notes"] },
      ],
    },
    table: {
      columns: ["name", "billingEmail", "projects.count", "defaultCurrency"],
      mobile: {
        title: "name",
        subtitle: "billingEmail",
        value: "defaultCurrency",
        meta: ["projects.count"],
      },
      search: ["name", "notes"],
      sort: { key: "name", direction: "asc" },
    },
    detail: {
      sections: [{ fields: ["billingEmail", "defaultCurrency", "notes"] }],
    },
    copy: {
      empty: "Accounts group your projects and billing.",
      deleteWarning: "Deleting an account detaches its projects.",
    },
  },
});

const ExpenseSchema = z.object({
  id: z.string(),
  date: z.string(),
  vendor: z.string(),
  description: z.string(),
  category: z.enum(["software", "meals", "travel"]),
  currency: z.enum(["CAD", "USD"]),
  exchangeRate: z.number().nullable(),
  subtotalCents: z.number().int(),
  taxCents: z.number().int(),
  totalCents: z.number().int(),
  itcEligible: z.boolean(),
  paidBy: z.enum(["company", "shareholder"]),
  accountId: z.string().nullable(),
  projectId: z.string().nullable(),
  receipt: z.string().nullable(),
});
type ExpenseRow = z.output<typeof ExpenseSchema>;

const ExpenseFormSchema = z.object({
  date: z.string().min(1),
  vendor: z.string().min(1),
  description: z.string().optional(),
  category: z.enum(["software", "meals", "travel"]),
  currency: z.enum(["CAD", "USD"]),
  exchangeRate: z.number().optional(),
  subtotalCents: z.number().int(),
  taxCents: z.number().int().optional(),
  itcEligible: z.boolean().optional(),
  paidBy: z.enum(["company", "shareholder"]),
  accountId: z.string().optional(),
});
const CreateExpenseSchema = z.object({
  date: z.string(),
  vendor: z.string(),
  description: z.string().optional(),
  category: z.enum(["software", "meals", "travel"]),
  currency: z.enum(["CAD", "USD"]),
  exchangeRate: z.number().nullable().optional(),
  subtotalCents: z.number().int(),
  taxCents: z.number().int().optional(),
  itcEligible: z.boolean().optional(),
  paidBy: z.enum(["company", "shareholder"]),
  accountId: z.string().nullable().optional(),
});
const UpdateExpenseSchema = CreateExpenseSchema.partial();
const ListExpenseSchema = z.object({
  accountIds: z.array(z.string()).optional(),
});

const toExpenseInput = (
  values: z.output<typeof ExpenseFormSchema>,
): Partial<z.input<typeof CreateExpenseSchema>> => ({
  date: values.date,
  vendor: values.vendor,
  description: values.description ?? "",
  category: values.category,
  currency: values.currency,
  exchangeRate: values.currency === "USD" ? (values.exchangeRate ?? 1.4) : null,
  subtotalCents: values.subtotalCents,
  taxCents: values.taxCents ?? 0,
  itcEligible: values.itcEligible ?? false,
  paidBy: values.paidBy,
  accountId: values.accountId || null,
});

const toExpenseDraft = (row: ExpenseRow): Record<string, unknown> => ({
  date: row.date,
  vendor: row.vendor,
  description: row.description,
  category: row.category,
  currency: row.currency,
  exchangeRate: row.exchangeRate ?? undefined,
  subtotalCents: row.subtotalCents,
  taxCents: row.taxCents,
  itcEligible: row.itcEligible,
  paidBy: row.paidBy,
  accountId: row.accountId ?? "",
});

const ExpenseEntity = mirrorDefineEntity<
  Viewer,
  "expense",
  typeof ExpenseSchema,
  typeof CreateExpenseSchema,
  typeof UpdateExpenseSchema,
  typeof ListExpenseSchema
>({
  ref: "expense",
  noun: { singular: "expense", plural: "expenses" },
  path: "/expenses",
  icon: "wallet",
  schemas: {
    row: ExpenseSchema,
    create: CreateExpenseSchema,
    update: UpdateExpenseSchema,
    list: ListExpenseSchema,
  },
  key: { fields: ["id"] },
  heading: ({ vendor }) => vendor,
  access: staffOnly,
  sync: { tier: "local", offline: "online", version: 1 },
  ui: {
    fields: {
      date: { label: "Date", format: { as: "date" } },
      vendor: { label: "Vendor" },
      description: {
        label: "Business purpose",
        width: "full",
        format: { as: "markdown" },
      },
      category: {
        label: "Category",
        format: {
          as: "enum",
          labels: { software: "Software", meals: "Meals", travel: "Travel" },
        },
        note: ({ category }) =>
          category === "meals" ? "Meals are 50% deductible." : undefined,
      },
      currency: {
        label: "Currency",
        format: { as: "enum", labels: { CAD: "CAD", USD: "USD" } },
      },
      subtotalCents: {
        label: "Subtotal",
        format: { as: "money", currency: "currency" },
      },
      taxCents: {
        label: "Tax",
        format: { as: "money", currency: "currency" },
      },
      totalCents: {
        label: "Total",
        readOnly: true,
        format: { as: "money", currency: "currency" },
        sortBy: "totalCad",
      },
      itcEligible: { label: "ITC eligible", format: { as: "boolean" } },
      paidBy: {
        label: "Paid by",
        format: {
          as: "enum",
          labels: { company: "Company", shareholder: "Shareholder" },
          tones: { company: "neutral", shareholder: "accent" },
        },
      },
      accountId: {
        label: "Account",
        format: { as: "ref", to: "account", empty: "No account" },
      },
      projectId: {
        label: "Project",
        format: { as: "ref", to: "project", empty: "No project" },
      },
      receipt: {
        label: "Receipt",
        readOnly: true,
        format: { as: "custom", id: "receipt" },
      },
    },
    computed: {
      fiscalYear: {
        label: "Fiscal year",
        value: (row) => Number(row.date.slice(0, 4)),
      },
      totalCad: {
        label: "Total in CAD",
        format: { as: "money", currency: "CAD" },
        value: (row) =>
          row.currency === "USD"
            ? Math.round(row.totalCents * (row.exchangeRate ?? 1.4))
            : row.totalCents,
      },
    },
    form: {
      schema: ExpenseFormSchema,
      toDraft: toExpenseDraft,
      toInput: toExpenseInput,
      defaults: () => ({
        date: "2027-01-15",
        currency: "CAD",
        category: "software",
        paidBy: "company",
        accountId: "acc-default",
      }),
      fields: {
        exchangeRate: {
          label: "CAD per 1 USD",
          widget: "number",
          when: ({ currency }) => currency === "USD",
        },
      },
      sections: [
        { fields: ["date", "vendor", "description", "category"] },
        {
          title: "Amount",
          fields: [
            "currency",
            "exchangeRate",
            "subtotalCents",
            "taxCents",
            "paidBy",
          ],
        },
        {
          title: "Tax and links",
          collapsed: true,
          fields: ["itcEligible", "accountId"],
        },
      ],
    },
    table: {
      columns: [
        "vendor",
        "date",
        "category",
        "totalCents",
        "receipt",
        "paidBy",
      ],
      hidden: ["taxCents"],
      mobile: {
        title: "vendor",
        subtitle: "category",
        value: "totalCents",
        badge: "paidBy",
        meta: ["date", "receipt"],
      },
      search: ["vendor", "description"],
      facets: ["fiscalYear", "category", "paidBy", "itcEligible"],
      sort: { key: "totalCents", direction: "desc" },
      summary: "expenseTotals",
    },
    detail: {
      subtitle: "category",
      badge: "paidBy",
      sections: [
        {
          fields: [
            "date",
            "fiscalYear",
            "totalCad",
            "accountId",
            "projectId",
            "receipt",
            "description",
          ],
        },
      ],
    },
    copy: {
      empty: "No expenses recorded yet.",
      deleteWarning: "The expense and its receipt will be permanently deleted.",
    },
  },
});

const LinkSchema = z.object({
  id: z.string(),
  projectId: z.string(),
  kind: z.enum(["repo", "docs"]),
  label: z.string(),
  url: z.string(),
  staffOnly: z.boolean(),
  createdAt: z.string(),
});
const LinkFormSchema = z.object({
  projectId: z.string().min(1),
  kind: z.enum(["repo", "docs"]),
  label: z.string().min(1),
  url: z.string().min(1),
  staffOnly: z.boolean().optional(),
});
const CreateLinkSchema = LinkFormSchema;
const UpdateLinkSchema = LinkFormSchema.partial();
const ListLinkSchema = z.object({ projectIds: z.array(z.string()).optional() });

const ResourceLinkEntity = mirrorDefineEntity<
  Viewer,
  "resourceLink",
  typeof LinkSchema,
  typeof CreateLinkSchema,
  typeof UpdateLinkSchema,
  typeof ListLinkSchema
>({
  ref: "resourceLink",
  noun: { singular: "link", plural: "links" },
  path: "/links",
  icon: "link-2",
  schemas: {
    row: LinkSchema,
    create: CreateLinkSchema,
    update: UpdateLinkSchema,
    list: ListLinkSchema,
  },
  key: { fields: ["id"] },
  heading: ({ label }) => label,
  access: {
    audience: ["staff", "client"],
    read: (viewer, { staffOnly: internal }) => isStaff(viewer) || !internal,
    create: isStaff,
    update: isStaff,
    remove: isStaff,
  },
  sync: { tier: "local", offline: "queue", version: 1 },
  ui: {
    fields: {
      projectId: {
        label: "Project",
        readOnly: "on-edit",
        format: { as: "ref", to: "project" },
      },
      kind: {
        label: "Kind",
        format: { as: "enum", labels: { repo: "Repository", docs: "Docs" } },
      },
      label: { label: "Label" },
      url: { label: "URL", width: "full", format: { as: "url" } },
      staffOnly: {
        label: "Staff only",
        format: { as: "boolean" },
        visible: isStaff,
      },
      createdAt: { label: "Added", readOnly: true, format: { as: "datetime" } },
    },
    form: {
      schema: LinkFormSchema,
      defaults: () => ({ kind: "repo", projectId: "proj-default" }),
      sections: [
        { fields: ["projectId", "kind", "label", "url", "staffOnly"] },
      ],
    },
    table: {
      columns: ["label", "kind", "url", "staffOnly"],
      hidden: ["createdAt"],
      mobile: {
        title: "label",
        subtitle: "url",
        badge: "staffOnly",
        meta: ["kind"],
      },
      search: ["label", "url"],
      facets: ["kind", "staffOnly"],
      sort: { key: "createdAt", direction: "asc" },
    },
    detail: {
      badge: "staffOnly",
      sections: [{ fields: ["projectId", "kind", "url", "createdAt"] }],
    },
  },
});

// Plain NodeDefinitions (escape-hatch level (d)) — no `ui` or `schemas`.
type ProjectRow = { id: string; key: string; name: string };
const ProjectNode = mirrorDefineNode<Viewer, "project", ProjectRow>({
  ref: "project",
  title: "Projects",
  path: "/projects",
  icon: "folder-kanban",
  audience: ["staff", "client"],
  record: {
    heading: ({ name }) => name,
    path: ({ key }) => `/projects/${key}`,
    query: "listProjects",
  },
});

type OpsTargetRow = { id: string; name: string };
const OpsNode = mirrorDefineNode<Viewer, "ops", OpsTargetRow>({
  ref: "ops",
  title: "Operations",
  path: "/ops",
  icon: "activity",
  audience: ["staff"],
  keywords: ["uptime", "deploys"],
  record: {
    heading: ({ name }) => name,
    query: "listOpsTargets",
  },
});

// ---------------------------------------------------------------------------
// Test harness helpers
// ---------------------------------------------------------------------------

const makeMemorySource = <Row extends { id: string }>(
  initialRows: readonly Row[],
) => {
  let rows = [...initialRows];
  const create = vi.fn(async (input: Record<string, unknown>): Promise<Row> => {
    const next = {
      id: `created-${rows.length + 1}`,
      ...input,
    } as unknown as Row;
    rows = [...rows, next];
    return next;
  });
  const update = vi.fn(
    async (id: string, patch: Record<string, unknown>): Promise<Row> => {
      const existing = rows.find((item) => item.id === id);
      const updated = { ...existing, ...patch, id } as Row;
      rows = rows.map((item) => (item.id === id ? updated : item));
      return updated;
    },
  );
  const remove = vi.fn(async (ids: readonly string[]) => {
    rows = rows.filter((item) => !ids.includes(item.id));
  });

  const source: EntitySource<Row, any, any> = {
    useRow: (id): SourceState<Row | null> => ({
      data: id ? (rows.find((item) => item.id === id) ?? null) : null,
      loading: false,
    }),
    useRows: (query): SourceState<readonly Row[]> => {
      const filtered = rows.filter((row) => {
        if (!query) return true;
        return Object.entries(query).every(([key, expected]) => {
          if (expected === undefined) return true;
          if (key.endsWith("Ids") && Array.isArray(expected)) {
            const singular = key.slice(0, -1);
            return expected.includes(
              (row as Record<string, unknown>)[singular],
            );
          }
          return (row as Record<string, unknown>)[key] === expected;
        });
      });
      return { data: filtered, loading: false };
    },
    useCount: (query): SourceState<number> => {
      const state = source.useRows(query);
      return { data: state.data.length, loading: false };
    },
    getRow: (id) => rows.find((item) => item.id === id) ?? null,
    getCount: (query) => source.useRows(query).data.length,
    mutate: { create, update, remove },
  };
  return { source, create, update, remove, getRows: () => rows };
};

const wrap = (node: ReactNode, queryClient = new QueryClient()) => (
  <QueryClientProvider client={queryClient}>
    <UIProvider reducedMotion>{node}</UIProvider>
  </QueryClientProvider>
);

const settleQueries = async (queryClient: QueryClient) => {
  for (let i = 0; i < 15; i++) {
    await wait(10);
    if (queryClient.isFetching() === 0) return;
  }
};

// ---------------------------------------------------------------------------
// 1. Structural zero-cast compatibility (Zod 4 & Zod 3)
// ---------------------------------------------------------------------------

describe("structural compatibility (zero casts)", () => {
  it("accepts Zod 4 mirror defineEntity/defineNode outputs and Zod 3 schemas with zero casts", () => {
    const z3Row = z3.object({ id: z3.string(), title: z3.string() });
    const z3Create = z3.object({ title: z3.string().min(1) });
    const z3Update = z3Create.partial();
    const z3List = z3.object({});

    const z3Entity = {
      ref: "z3item" as const,
      noun: { singular: "item", plural: "items" },
      path: "/items" as const,
      schemas: { row: z3Row, create: z3Create, update: z3Update, list: z3List },
      key: { fields: ["id"] as ["id"] },
      heading: (row: z3.output<typeof z3Row>) => row.title,
      access: staffOnly,
      ui: {
        fields: { title: { label: "Title" } },
        form: {
          schema: z3Create,
          sections: [{ fields: ["title"] }],
        },
        table: {
          columns: ["title"],
          mobile: { title: "title" },
          search: ["title"],
          sort: { key: "title" as const, direction: "asc" as const },
        },
      },
    };

    const z3Source = makeMemorySource([{ id: "1", title: "Hello Zod 3" }]);
    const accountSource = makeMemorySource([
      {
        id: "acc-1",
        name: "Northwind",
        billingEmail: "ap@northwind.test",
        defaultCurrency: "USD" as const,
        notes: "Primary account",
      },
    ]);

    const router = {
      push: vi.fn(),
      replace: vi.fn(),
      back: vi.fn(),
      canGoBack: () => false,
      useParams: () => ({}),
    };

    // Zero casts anywhere in bindEntityUi or createEntityUi!
    const boundAccount = bindEntityUi(AccountEntity, {});
    const boundZ3 = bindEntityUi(z3Entity, {});

    type Ref = "account" | "z3item" | "project" | "ops";
    const ui = createEntityUi<Viewer, Ref>({
      entities: { account: boundAccount, z3item: boundZ3 },
      nodes: { project: ProjectNode, ops: OpsNode },
      source: (ref) =>
        ref === "account" ? accountSource.source : z3Source.source,
      useViewer: () => ({ id: "u1", role: "staff" }),
      matchesAudience: (v, aud) => Boolean(v && aud.includes(v.role)),
      router,
    });

    render(wrap(<ui.List of="z3item" />));
    expect(document.body.textContent).toContain("Hello Zod 3");
  });
});

// ---------------------------------------------------------------------------
// 2. List behavior: sortBy, hidden, mobile slots, search, facets, summary, <rel>.count, viewer gating
// ---------------------------------------------------------------------------

describe("Entity List", () => {
  const sampleAccounts = [
    {
      id: "acc-1",
      name: "Acme Corp",
      billingEmail: "ap@acme.test",
      defaultCurrency: "USD" as const,
      notes: "secret-search-keyword",
    },
    {
      id: "acc-2",
      name: "Boreal Labs",
      billingEmail: "billing@boreal.test",
      defaultCurrency: "CAD" as const,
      notes: "regular notes",
    },
  ];

  const sampleExpenses: ExpenseRow[] = [
    {
      id: "exp-cad",
      date: "2026-06-01",
      vendor: "Maple Cloud",
      description: "Hosting renewal",
      category: "software",
      currency: "CAD",
      exchangeRate: null,
      subtotalCents: 12000,
      taxCents: 0,
      totalCents: 12000, // 120 CAD
      itcEligible: true,
      paidBy: "company",
      accountId: "acc-1",
      projectId: "proj-1",
      receipt: "rec-1.pdf",
    },
    {
      id: "exp-usd",
      date: "2027-01-10",
      vendor: "Yankee Meals",
      description: "Team lunch in Austin",
      category: "meals",
      currency: "USD",
      exchangeRate: 1.5,
      subtotalCents: 10000,
      taxCents: 0,
      totalCents: 10000, // 100 USD = 150 CAD (> 120 CAD!)
      itcEligible: false,
      paidBy: "shareholder",
      accountId: "acc-2",
      projectId: null,
      receipt: null,
    },
  ];

  it("sorts by sortBy (CAD total) while displaying original currency, hides defaultHidden columns, filters via search/facets, and updates summary with filtered rows", () => {
    const expenseSource = makeMemorySource(sampleExpenses);
    const summarySpy = vi.fn();

    const ExpenseSummary = ({ rows }: { rows: readonly ExpenseRow[] }) => {
      summarySpy(rows.map((r) => r.id));
      const totalCad = rows.reduce(
        (sum, r) =>
          sum +
          (r.currency === "USD"
            ? Math.round(r.totalCents * (r.exchangeRate ?? 1.4))
            : r.totalCents),
        0,
      );
      return (
        <View testID="expense-totals-strip">
          <Text>{`Filtered count: ${rows.length} · CAD cents: ${totalCad}`}</Text>
        </View>
      );
    };

    const expenseUi = bindEntityUi(ExpenseEntity, {
      fields: {
        receipt: {
          cell: ({ value }) => (
            <Text>{value ? "Has receipt" : "No receipt"}</Text>
          ),
        },
      },
      summaries: { expenseTotals: ExpenseSummary },
    });

    const ui = createEntityUi<Viewer, "expense" | "account" | "project">({
      entities: { expense: expenseUi },
      nodes: { project: ProjectNode },
      source: () => expenseSource.source,
      useViewer: () => ({ id: "u1", role: "staff" }),
      matchesAudience: (v, aud) => Boolean(v && aud.includes(v.role)),
      router: {
        push: vi.fn(),
        replace: vi.fn(),
        back: vi.fn(),
        canGoBack: () => false,
        useParams: () => ({}),
      },
    });

    render(wrap(<ui.List of="expense" />));

    // Default sort is `totalCents` desc with `sortBy: "totalCad"`:
    // $100.00 USD (= 150 CAD) MUST appear BEFORE $120.00 CAD (= 120 CAD)!
    const text = document.body.textContent ?? "";
    expect(text).toContain("$100.00 USD");
    expect(text).toContain("$120.00 CAD");
    expect(text.indexOf("Yankee Meals")).toBeLessThan(
      text.indexOf("Maple Cloud"),
    );

    // `taxCents` is declared in `hidden` -> defaultHidden (not shown initially).
    expect(text).not.toContain("Tax");
    // Summary initially receives both filtered rows.
    expect(getTestId("expense-totals-strip").textContent).toContain(
      "Filtered count: 2 · CAD cents: 27000",
    );

    // Search matches non-column `description` field ("Austin") and updates summary!
    const searchInput = document.querySelector<HTMLInputElement>(
      'input[placeholder="Search expenses"]',
    );
    expect(searchInput).toBeTruthy();
    type(searchInput, "Austin");

    expect(document.body.textContent).toContain("Yankee Meals");
    expect(document.body.textContent).not.toContain("Maple Cloud");
    expect(getTestId("expense-totals-strip").textContent).toContain(
      "Filtered count: 1 · CAD cents: 15000",
    );

    // Clear search, then toggle the boolean `itcEligible` facet!
    type(searchInput, "");
    const itcToggle = queryRole("button", "ITC eligible");
    expect(itcToggle).toBeTruthy();
    press(itcToggle);
    expect(document.body.textContent).toContain("Maple Cloud");
    expect(document.body.textContent).not.toContain("Yankee Meals");
    expect(getTestId("expense-totals-strip").textContent).toContain(
      "Filtered count: 1 · CAD cents: 12000",
    );
  });

  it("resolves <rel>.count columns via one batch call (no N+1) and renders mobile card slots at phone width", () => {
    const accountSource = makeMemorySource(sampleAccounts);
    const useColumnCounts = vi.fn(() => ({
      projects: new Map([
        ["acc-1", 4],
        ["acc-2", 0],
      ]),
    }));

    const ui = createEntityUi<Viewer, "account" | "project" | "expense">({
      entities: { account: AccountEntity },
      nodes: { project: ProjectNode },
      source: () => accountSource.source,
      useViewer: () => ({ id: "u1", role: "staff" }),
      matchesAudience: (v, aud) => Boolean(v && aud.includes(v.role)),
      useColumnCounts,
      router: {
        push: vi.fn(),
        replace: vi.fn(),
        back: vi.fn(),
        canGoBack: () => false,
        useParams: () => ({}),
      },
    });

    setWindowWidth(390);
    render(wrap(<ui.List of="account" />));

    // Called once for the list render (never N+1 per row).
    expect(useColumnCounts).toHaveBeenCalledTimes(1);
    const text = document.body.textContent ?? "";
    expect(text).toContain("Acme Corp");
    expect(text).toContain("ap@acme.test");
    expect(text).toContain("4");
    expect(text).toContain("USD");

    // Search also matches non-column `notes` field ("secret-search-keyword").
    const searchInput = document.querySelector<HTMLInputElement>(
      'input[placeholder="Search accounts"]',
    );
    type(searchInput, "secret-search-keyword");
    expect(document.body.textContent).toContain("Acme Corp");
    expect(document.body.textContent).not.toContain("Boreal Labs");
  });

  it("gates Create and Delete actions by viewer permissions and shows delete warning", async () => {
    const linkSource = makeMemorySource([
      {
        id: "l1",
        projectId: "p1",
        kind: "repo" as const,
        label: "Public Docs",
        url: "https://example.com/docs",
        staffOnly: false,
        createdAt: "2027-01-01",
      },
      {
        id: "l2",
        projectId: "p1",
        kind: "docs" as const,
        label: "Internal Runbook",
        url: "https://example.com/internal",
        staffOnly: true,
        createdAt: "2027-01-02",
      },
    ]);

    let currentViewer: Viewer = { id: "c1", role: "client" };
    const ui = createEntityUi<Viewer, "resourceLink" | "project">({
      entities: { resourceLink: ResourceLinkEntity },
      nodes: { project: ProjectNode },
      source: () => linkSource.source,
      useViewer: () => currentViewer,
      matchesAudience: (v, aud) => Boolean(v && aud.includes(v.role)),
      router: {
        push: vi.fn(),
        replace: vi.fn(),
        back: vi.fn(),
        canGoBack: () => false,
        useParams: () => ({}),
      },
    });

    const view = render(wrap(<ui.List of="resourceLink" />));
    // Client cannot see staffOnly rows, staffOnly column, Create, or Select-all Delete.
    expect(document.body.textContent).toContain("Public Docs");
    expect(document.body.textContent).not.toContain("Internal Runbook");
    expect(queryTestId("entity-create-resourceLink")).toBeNull();
    expect(queryTestId("select-all")).toBeNull();

    // Staff sees everything + Create + bulk Delete.
    currentViewer = { id: "s1", role: "staff" };
    view.rerender(wrap(<ui.List of="resourceLink" />));
    expect(document.body.textContent).toContain("Internal Runbook");
    expect(getTestId("entity-create-resourceLink")).toBeTruthy();
    expect(getTestId("select-all")).toBeTruthy();

    // Select all and delete via ConfirmDialog.
    press(getTestId("select-all"));
    press(getRole("button", "Delete"));
    await act(async () => press(getTestId("confirm-action")));
    expect(linkSource.remove).toHaveBeenCalledWith(["l1", "l2"]);
  });
});

// ---------------------------------------------------------------------------
// 3. Detail behavior: sections, ref RecordLinks, computed fields, panels, breadcrumbs, Hub
// ---------------------------------------------------------------------------

describe("Entity Detail, Hub & RelatedPage", () => {
  it("renders metadata, computed fields, ref RecordLinks, inline panels, custom actions, and breadcrumbs", async () => {
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    const expenseRow: ExpenseRow = {
      id: "exp-1",
      date: "2027-03-14",
      vendor: "Acme Hosting",
      description: "Production **infrastructure**",
      category: "software",
      currency: "USD",
      exchangeRate: 1.4,
      subtotalCents: 10000,
      taxCents: 0,
      totalCents: 10000,
      itcEligible: true,
      paidBy: "shareholder",
      accountId: "acc-1",
      projectId: null,
      receipt: "invoice.pdf",
    };

    const expenseSource = makeMemorySource([expenseRow]);
    const accountSource = makeMemorySource([
      {
        id: "acc-1",
        name: "Northwind",
        billingEmail: "ap@northwind.test",
        defaultCurrency: "CAD" as const,
        notes: null,
      },
    ]);
    const router = {
      push: vi.fn(),
      replace: vi.fn(),
      back: vi.fn(),
      canGoBack: () => false,
      useParams: () => ({}),
    };
    const exportSpy = vi.fn();

    const expenseUi = bindEntityUi(ExpenseEntity, {
      fields: {
        receipt: {
          detail: ({ value }) => (
            <Text testID="custom-detail-receipt">{`File: ${String(value)}`}</Text>
          ),
        },
      },
      panels: [
        {
          key: "amounts",
          title: "Amounts breakdown",
          Component: ({ row }) => (
            <Text testID="amounts-panel">{`Subtotal ${row.subtotalCents}`}</Text>
          ),
        },
      ],
      actions: ({ row }) => [
        {
          id: "export",
          slot: "bar",
          label: "Export",
          icon: Download,
          run: () => exportSpy(row.id),
          testID: "custom-action-export",
        },
      ],
    });

    const ui = createEntityUi<Viewer, "account" | "expense" | "project">({
      entities: { account: AccountEntity, expense: expenseUi },
      nodes: { project: ProjectNode },
      source: (ref) =>
        ref === "account" ? accountSource.source : expenseSource.source,
      useViewer: () => ({ id: "u1", role: "staff" }),
      matchesAudience: (v, aud) => Boolean(v && aud.includes(v.role)),
      useRefLabel: (ref, id) =>
        ref === "account" && id === "acc-1" ? "Northwind" : undefined,
      router,
    });

    render(wrap(<ui.Detail of="expense" id="exp-1" />, queryClient));
    await settleQueries(queryClient);

    const text = document.body.textContent ?? "";
    expect(text).toContain("Acme Hosting");
    // Computed fields: fiscalYear + totalCad
    expect(text).toContain("2027");
    expect(text).toContain("$140.00 CAD");
    // Ref RecordLink resolves label and navigates on press
    const refLink = getTestId("detail-ref-account-acc-1");
    expect(refLink.textContent).toBe("Northwind");
    press(refLink);
    expect(router.push).toHaveBeenCalledWith("/accounts/acc-1");
    // Empty ref falls back to `format.empty`
    expect(text).toContain("No project");
    // Level (a) custom detail renderer
    expect(getTestId("custom-detail-receipt").textContent).toBe(
      "File: invoice.pdf",
    );
    // Level (b) inline panel
    expect(getTestId("detail-panel-amounts").textContent).toContain(
      "Amounts breakdown",
    );
    expect(getTestId("amounts-panel").textContent).toBe("Subtotal 10000");
    // Level (b) custom RecordAction
    press(getTestId("custom-action-export"));
    expect(exportSpy).toHaveBeenCalledWith("exp-1");
    // Breadcrumbs include parent entity title ("Expenses")
    expect(text).toContain("Expenses");
  });

  it("renders Hub relationship links with counts and opens RelatedPage with scoped filtered List", async () => {
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    const accountSource = makeMemorySource([
      {
        id: "acc-1",
        name: "Northwind",
        billingEmail: "ap@northwind.test",
        defaultCurrency: "CAD" as const,
        notes: null,
      },
    ]);
    const expenseSource = makeMemorySource<ExpenseRow>([
      {
        id: "e1",
        date: "2027-01-05",
        vendor: "Northwind Cloud",
        description: "Scoped to acc-1",
        category: "software",
        currency: "CAD",
        exchangeRate: null,
        subtotalCents: 5000,
        taxCents: 0,
        totalCents: 5000,
        itcEligible: true,
        paidBy: "company",
        accountId: "acc-1",
        projectId: null,
        receipt: null,
      },
      {
        id: "e2",
        date: "2027-01-06",
        vendor: "Other Co",
        description: "Scoped to acc-2",
        category: "software",
        currency: "CAD",
        exchangeRate: null,
        subtotalCents: 9000,
        taxCents: 0,
        totalCents: 9000,
        itcEligible: false,
        paidBy: "company",
        accountId: "acc-2",
        projectId: null,
        receipt: null,
      },
    ]);
    const router = {
      push: vi.fn(),
      replace: vi.fn(),
      back: vi.fn(),
      canGoBack: () => false,
      useParams: () => ({}),
    };

    const ui = createEntityUi<Viewer, "account" | "expense" | "project">({
      entities: { account: AccountEntity, expense: ExpenseEntity },
      nodes: { project: ProjectNode },
      source: (ref) =>
        ref === "account" ? accountSource.source : expenseSource.source,
      useViewer: () => ({ id: "u1", role: "staff" }),
      matchesAudience: (v, aud) => Boolean(v && aud.includes(v.role)),
      router,
    });

    const view = render(
      wrap(<ui.Detail of="account" id="acc-1" />, queryClient),
    );
    await settleQueries(queryClient);

    // Hub renders grouped relationships ("Related" -> Projects, "Money" -> Expenses) with live count "1".
    const hub = getTestId("detail-hub-account");
    expect(hub.textContent).toContain("Projects");
    expect(hub.textContent).toContain("Expenses");
    expect(hub.textContent).toContain("1");

    // Mount RelatedPage for /accounts/acc-1/expenses -> scoped List shows only acc-1's expense!
    view.rerender(
      wrap(
        <ui.RelatedPage from="account" id="acc-1" rel="expenses" />,
        queryClient,
      ),
    );
    await settleQueries(queryClient);

    expect(document.body.textContent).toContain("Northwind Cloud");
    expect(document.body.textContent).not.toContain("Other Co");
  });
});

// ---------------------------------------------------------------------------
// 4. Form behavior: collapsible sections, when, note, readOnly: "on-edit",
//    locked fixed values via buildCreatePayload, afterSave saved-ID retry guard
// ---------------------------------------------------------------------------

describe("Entity Form", () => {
  it("supports collapsible sections, when, note, Footer, locked fixed values, and afterSave saved-ID retry guard without duplicate create", async () => {
    const expenseSource = makeMemorySource<ExpenseRow>([]);
    const accountSource = makeMemorySource([
      {
        id: "acc-locked",
        name: "Locked Parent Account",
        billingEmail: null,
        defaultCurrency: "CAD" as const,
        notes: null,
      },
    ]);

    let uploadAttempts = 0;
    const uploadSpy = vi.fn(async (savedRow: ExpenseRow) => {
      uploadAttempts += 1;
      if (uploadAttempts === 1) {
        throw new Error("Receipt upload failed");
      }
      return savedRow.id;
    });
    const onSaved = vi.fn();

    const ReceiptExtra = ({
      registerAfterSave,
    }: {
      registerAfterSave: (
        fn: ((row: ExpenseRow) => Promise<void>) | null,
      ) => void;
    }) => {
      useEffect(() => {
        registerAfterSave(async (row) => {
          await uploadSpy(row);
        });
        return () => registerAfterSave(null);
      }, [registerAfterSave]);
      return <Text testID="extra-receipt-box">Receipt uploader ready</Text>;
    };

    const DraftFooter = ({
      draft,
    }: {
      draft: Readonly<Record<string, unknown>>;
    }) => (
      <Text testID="form-draft-footer">{`Vendor draft: ${String(draft["vendor"] ?? "")}`}</Text>
    );

    const expenseUi = bindEntityUi(ExpenseEntity, {
      form: {
        Extra: ReceiptExtra,
        Footer: DraftFooter,
      },
    });

    const ui = createEntityUi<Viewer, "expense" | "account" | "project">({
      entities: { expense: expenseUi, account: AccountEntity },
      nodes: { project: ProjectNode },
      source: (ref) =>
        ref === "account" ? accountSource.source : expenseSource.source,
      useViewer: () => ({ id: "u1", role: "staff" }),
      matchesAudience: (v, aud) => Boolean(v && aud.includes(v.role)),
      router: {
        push: vi.fn(),
        replace: vi.fn(),
        back: vi.fn(),
        canGoBack: () => false,
        useParams: () => ({}),
      },
    });

    render(
      wrap(
        <ui.Form
          of="expense"
          mode="create"
          fixed={{ accountId: "acc-locked" }}
          onSaved={onSaved}
        />,
      ),
    );

    // Collapsible section "Tax and links" starts collapsed.
    const collapsedToggle = getTestId("form-section-toggle-2");
    expect(collapsedToggle.getAttribute("aria-label")).toBe("Tax and links");
    expect(collapsedToggle.getAttribute("aria-expanded")).toBe("false");

    // `when`: exchangeRate is hidden while currency is CAD (default).
    expect(queryTestId("field-exchangeRate")).toBeNull();

    // Fill vendor & subtotal; verify Footer sees live draft.
    type(getTestId("field-vendor"), "Cafe Bistro");
    type(getTestId("field-subtotalCents"), "42.50");
    expect(getTestId("form-draft-footer").textContent).toBe(
      "Vendor draft: Cafe Bistro",
    );
    expect(getTestId("extra-receipt-box").textContent).toBe(
      "Receipt uploader ready",
    );

    // First submit: create succeeds once, then afterSave throws "Receipt upload failed".
    await act(async () => press(getTestId("form-submit")));
    expect(expenseSource.create).toHaveBeenCalledTimes(1);
    // Locked `fixed` parent value won over entity default ("acc-default") via buildCreatePayload!
    expect(expenseSource.create).toHaveBeenCalledWith(
      expect.objectContaining({
        vendor: "Cafe Bistro",
        subtotalCents: 4250,
        accountId: "acc-locked",
      }),
    );
    expect(uploadSpy).toHaveBeenCalledTimes(1);
    expect(onSaved).not.toHaveBeenCalled();
    expect(document.body.textContent).toContain(
      "Your changes were not saved. Try again.",
    );

    // Retry submit: MUST NOT call `create` again! Calls `afterSave` with already-saved row!
    await act(async () => press(getTestId("form-submit")));
    expect(expenseSource.create).toHaveBeenCalledTimes(1);
    expect(uploadSpy).toHaveBeenCalledTimes(2);
    expect(uploadSpy).toHaveBeenLastCalledWith(
      expect.objectContaining({ id: "created-1", vendor: "Cafe Bistro" }),
    );
    expect(onSaved).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ id: "created-1", vendor: "Cafe Bistro" }),
    );
  });

  it("honors readOnly: 'on-edit' (editable on create, locked on edit) and dynamic note/when", () => {
    const linkSource = makeMemorySource([
      {
        id: "l1",
        projectId: "proj-1",
        kind: "repo" as const,
        label: "GitHub",
        url: "https://github.com/org/repo",
        staffOnly: false,
        createdAt: "2027-01-01",
      },
    ]);

    const ui = createEntityUi<Viewer, "resourceLink" | "project">({
      entities: { resourceLink: ResourceLinkEntity },
      nodes: { project: ProjectNode },
      source: () => linkSource.source,
      useViewer: () => ({ id: "u1", role: "staff" }),
      matchesAudience: (v, aud) => Boolean(v && aud.includes(v.role)),
      router: {
        push: vi.fn(),
        replace: vi.fn(),
        back: vi.fn(),
        canGoBack: () => false,
        useParams: () => ({}),
      },
    });

    const view = render(wrap(<ui.Form of="resourceLink" mode="create" />));
    expect(getTestId("field-projectId").hasAttribute("readonly")).toBe(false);

    view.rerender(
      wrap(
        <ui.Form of="resourceLink" mode="edit" row={linkSource.getRows()[0]} />,
      ),
    );
    expect(getTestId("field-projectId").hasAttribute("readonly")).toBe(true);
    expect(getTestId("field-label").hasAttribute("readonly")).toBe(false);
  });

  it("shows dynamic note and conditional when field when draft matches", () => {
    const expenseSource = makeMemorySource<ExpenseRow>([]);
    const ui = createEntityUi<Viewer, "expense" | "account" | "project">({
      entities: { expense: ExpenseEntity },
      nodes: { project: ProjectNode },
      source: () => expenseSource.source,
      useViewer: () => ({ id: "u1", role: "staff" }),
      matchesAudience: (v, aud) => Boolean(v && aud.includes(v.role)),
      router: {
        push: vi.fn(),
        replace: vi.fn(),
        back: vi.fn(),
        canGoBack: () => false,
        useParams: () => ({}),
      },
    });

    render(
      wrap(
        <ui.Form
          of="expense"
          mode="create"
          initialValues={{ currency: "USD", category: "meals" }}
        />,
      ),
    );

    expect(getTestId("field-exchangeRate")).toBeTruthy();
    expect(getTestId("note-category").textContent).toBe(
      "Meals are 50% deductible.",
    );
  });
});

// ---------------------------------------------------------------------------
// 5. Combined 4-level escape-hatch test on ONE shared navigation registry
// ---------------------------------------------------------------------------

describe("all 4 escape-hatch levels (a)-(d) on one shared registry", () => {
  it("mounts level (a) field overrides, level (b) views/panels/summaries/actions/whole-Detail, level (c) custom source/remove, and level (d) plain nodes together", async () => {
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    const router = {
      push: vi.fn(),
      replace: vi.fn(),
      back: vi.fn(),
      canGoBack: () => false,
      useParams: () => ({}),
    };

    const defaultSource = makeMemorySource<any>([]);
    // Level (c): custom dedicated EntitySource & custom remove mutation for expense.
    const customExpenseSource = makeMemorySource<ExpenseRow>([
      {
        id: "exp-99",
        date: "2027-02-01",
        vendor: "Board Vendor",
        description: "Test board item",
        category: "travel",
        currency: "CAD",
        exchangeRate: null,
        subtotalCents: 25000,
        taxCents: 0,
        totalCents: 25000,
        itcEligible: true,
        paidBy: "company",
        accountId: "acc-1",
        projectId: "proj-1",
        receipt: "ticket.pdf",
      },
    ]);
    const customRemove = vi.fn(async () => undefined);
    const accountSource = makeMemorySource([
      {
        id: "acc-1",
        name: "Acme Corp",
        billingEmail: "ap@acme.test",
        defaultCurrency: "USD" as const,
        notes: null,
      },
    ]);

    const boardQueries: unknown[] = [];

    // Level (a) + (b) + (c) on Expense
    const expenseUi = bindEntityUi(ExpenseEntity, {
      // (a) per-field cell, detail, editor
      fields: {
        receipt: {
          cell: ({ value }) => (
            <Text testID="level-a-cell">{`Badge:${String(value)}`}</Text>
          ),
        },
        vendor: {
          editor: ({ field, value, onChange }) => (
            <Input
              label={field.label}
              value={String(value ?? "")}
              onChangeText={onChange}
              testID="level-a-editor-vendor"
            />
          ),
        },
      },
      // (b) alternate view (`board`), summary, panel, actions
      views: {
        board: {
          title: "Board",
          Component: ({ query, rows }) => {
            boardQueries.push(query);
            return (
              <View testID="level-b-board">
                <Text>{`Board rows: ${rows.length} (${rows.map((r) => r.vendor).join(",")})`}</Text>
              </View>
            );
          },
        },
      },
      summaries: {
        expenseTotals: ({ rows }) => (
          <Text testID="level-b-summary">{`Summary count: ${rows.length}`}</Text>
        ),
      },
      // (c) custom source & custom remove override
      source: customExpenseSource.source,
      remove: customRemove,
    });

    // Level (b): whole Detail override on resourceLink
    const linkUi = bindEntityUi(ResourceLinkEntity, {
      Detail: ({ id }) => (
        <Text testID="level-b-whole-detail">{`Custom Detail for ${id}`}</Text>
      ),
    });

    const staffViewer: Viewer = { id: "s1", role: "staff" };
    const clientViewer: Viewer = { id: "c1", role: "client" };

    // Shared registry combining entities + level (d) plain NodeDefinitions (ProjectNode, OpsNode)!
    type Ref = "account" | "expense" | "resourceLink" | "project" | "ops";
    const ui = createEntityUi<Viewer, Ref>({
      entities: {
        account: AccountEntity,
        expense: expenseUi,
        resourceLink: linkUi,
      },
      nodes: {
        project: {
          node: ProjectNode,
          List: ({ parent, title }) => (
            <Text testID="level-d-node-list">{`Node list ${title} for ${String(parent["name"])}`}</Text>
          ),
        },
        ops: OpsNode,
      },
      source: (ref) =>
        ref === "account" ? accountSource.source : defaultSource.source,
      useViewer: () => staffViewer,
      matchesAudience: (v, aud) => Boolean(v && aud.includes(v.role)),
      icons: {
        "building-2": Building2,
        wallet: Wallet,
        "link-2": Link2,
        "folder-kanban": FolderKanban,
        activity: Activity,
      },
      router,
    });

    // Level (d): shared `menu` and `commands` include entities AND plain nodes, filtered by audience!
    expect(ui.menu(staffViewer).map((item) => item.id)).toEqual([
      "account",
      "expense",
      "resourceLink",
      "project",
      "ops",
    ]);
    expect(ui.menu(clientViewer).map((item) => item.id)).toEqual([
      "resourceLink",
      "project",
    ]);
    const staffCommands = ui.commands(staffViewer);
    expect(staffCommands.find((c) => c.id === "nav:ops")?.keywords).toEqual([
      "uptime",
      "deploys",
    ]);
    staffCommands.find((c) => c.id === "nav:ops")?.onSelect();
    expect(router.push).toHaveBeenCalledWith("/ops");

    // Mount all 4 levels together in one tree!
    const Harness = () => {
      const [view, setView] = useState("table");
      return (
        <View>
          <ui.List
            of="expense"
            view={view}
            onViewChange={setView}
            query={{ accountId: "acc-1" }}
          />
          <ui.Form of="expense" mode="create" />
          <ui.Detail of="resourceLink" id="l-42" />
          <ui.RecordLink to="ops" id="target-1" testID="level-d-record-link">
            Fleet Target 1
          </ui.RecordLink>
          <ui.RelatedPage from="account" id="acc-1" rel="projects" />
        </View>
      );
    };

    render(wrap(<Harness />, queryClient));
    await settleQueries(queryClient);

    // Level (a): custom cell & custom form editor rendered!
    expect(getTestId("level-a-cell").textContent).toBe("Badge:ticket.pdf");
    expect(getTestId("level-a-editor-vendor")).toBeTruthy();

    // Level (b): summary, whole Detail override, and switching to alternate `board` view!
    expect(getTestId("level-b-summary").textContent).toBe("Summary count: 1");
    expect(getTestId("level-b-whole-detail").textContent).toBe(
      "Custom Detail for l-42",
    );
    press(getRole("radio", "Board"));
    expect(getTestId("level-b-board").textContent).toContain(
      "Board rows: 1 (Board Vendor)",
    );
    expect(boardQueries[0]).toEqual({ accountId: "acc-1" });

    // Level (c): custom `remove` override executes when deleting from table!
    press(getRole("radio", "Table"));
    press(getTestId("select-all"));
    press(getRole("button", "Delete"));
    await act(async () => press(getTestId("confirm-action")));
    expect(customRemove).toHaveBeenCalledWith(["exp-99"]);
    expect(customExpenseSource.remove).not.toHaveBeenCalled();

    // Level (d): RecordLink to plain node AND RelatedPage targeting plain node both work!
    press(getTestId("level-d-record-link"));
    expect(router.push).toHaveBeenCalledWith("/ops/target-1");
    expect(getTestId("level-d-node-list").textContent).toBe(
      "Node list Projects for Acme Corp",
    );
  });
});
