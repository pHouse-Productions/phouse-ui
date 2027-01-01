import { describe, expect, it } from "vitest";
import {
  MAX_BREADCRUMB_PARENTS,
  buildBreadcrumbs,
  buildCreatePayload,
  fitBreadcrumbs,
  formatQueryParams,
  formatVia,
  groupPanels,
  groupRelationships,
  isInScope,
  parseVia,
  recordHref,
  relatedBySlug,
  relationshipCriteria,
  relationshipHref,
  relationshipScope,
  relationshipSlug,
  stripScopedParams,
  visiblePanels,
  visibleRelationships,
  type Lookup,
  type RecordNode,
  type Row,
} from "./index";

type Viewer = {
  id: string;
  role: "admin" | "staff" | "restricted";
  onlyOrgId?: string;
};

type Ref = "org" | "clinic" | "booking" | "hoursDay" | "note" | "link";

type Org = Row & { name: string };
type Clinic = Row & { orgId: string; name: string; hidden?: boolean };
type Booking = Row & {
  clinicId: string;
  professionalId: string;
  hoursDayId?: string;
  status: string;
  title: string;
};
type HoursDay = Row & {
  clinicId: string;
  professionalId: string;
  date: string;
};
type Note = Row & { bookingId: string; body: string };
type LinkRow = Row & {
  fromType: string;
  fromId: string;
  toType: string;
  toId: string;
};

const compositeId = "2027-01-01_clinic1_prof1";

const isValidId = (ref: Ref, id: string): boolean => {
  if (ref === "hoursDay") {
    return /^\d{4}-\d{2}-\d{2}_[a-z0-9-]+_[a-z0-9-]+$/i.test(id);
  }
  return /^[a-z0-9-]+$/i.test(id);
};

const orgNode: RecordNode<Org, Viewer, Ref> = {
  ref: "org",
  title: "Organizations",
  path: "/orgs",
  heading: (row) => row.name,
  related: [
    {
      key: "clinics",
      title: "Clinics",
      to: "clinic",
      group: "Directory",
      where: (row) => ({ orgId: row.id }),
      fixed: (row) => ({ orgId: row.id }),
    },
  ],
};

const clinicNode: RecordNode<Clinic, Viewer, Ref> = {
  ref: "clinic",
  title: "Clinics",
  path: "/clinics",
  heading: (row) => row.name,
  parent: (row) => ({ ref: "org", id: row.orgId, rel: "clinics" }),
  visible: (row, viewer) => !row.hidden || viewer?.role === "admin",
  related: [
    {
      key: "bookings",
      title: "Bookings",
      to: "booking",
      group: "Operations",
      where: (row) => ({ clinicIds: [row.id] }),
      fixed: (row) => ({ clinicId: row.id }),
      initial: () => ({ status: "open" }),
      canCreate: (_row, viewer) => viewer?.role !== "restricted",
    },
    {
      key: "urgentBookings",
      title: "Urgent bookings",
      to: "booking",
      group: "Operations",
      where: (row) => ({ clinicIds: [row.id], status: ["urgent"] }),
      fixed: (row) => ({ clinicId: row.id, status: "urgent" }),
    },
    {
      key: "payStatements",
      title: "Pay statements",
      to: "booking",
      group: "Finance",
      where: (row) => ({ clinicIds: [row.id], status: ["billed"] }),
      visible: (_row, viewer) => viewer?.role === "admin",
    },
    {
      key: "hoursDays",
      title: "Hours days",
      to: "hoursDay",
      where: (row) => ({ clinicId: row.id }),
    },
  ],
  panels: [
    {
      key: "billingSummary",
      title: "Billing summary",
      placement: "page",
      group: "Finance",
      visible: (_row, viewer) => viewer?.role === "admin",
      Component: "BillingSummary",
    },
    {
      key: "quickStats",
      title: "Quick stats",
      placement: "inline",
      Component: "QuickStats",
    },
  ],
};

const bookingNode: RecordNode<Booking, Viewer, Ref> = {
  ref: "booking",
  title: "Bookings",
  path: "/bookings",
  heading: (row) => row.title,
  defaultCriteria: { status: ["open", "confirmed"], archived: false },
  parent: (row) =>
    row.hoursDayId
      ? { ref: "hoursDay", id: row.hoursDayId, rel: "bookings" }
      : { ref: "clinic", id: row.clinicId, rel: "bookings" },
  related: [
    {
      key: "notes",
      title: "Notes",
      to: "note",
      where: (row) => ({ bookingId: row.id }),
    },
  ],
};

const hoursDayNode: RecordNode<HoursDay, Viewer, Ref> = {
  ref: "hoursDay",
  title: "Hours days",
  path: "/hours",
  heading: (row) => `${row.date} (${row.clinicId})`,
  parent: (row) => ({ ref: "clinic", id: row.clinicId, rel: "hours-days" }),
  related: [
    {
      key: "bookings",
      title: "Bookings",
      to: "booking",
      where: (row) => ({
        clinicIds: [row.clinicId],
        professionalIds: [row.professionalId],
      }),
      fixed: (row) => ({
        clinicId: row.clinicId,
        professionalId: row.professionalId,
      }),
    },
  ],
};

const noteNode: RecordNode<Note, Viewer, Ref> = {
  ref: "note",
  title: "Notes",
  path: "/notes",
  heading: (row) => row.body,
  parent: (row) => ({ ref: "booking", id: row.bookingId, rel: "notes" }),
};

const linkNode: RecordNode<LinkRow, Viewer, Ref> = {
  ref: "link",
  title: "Links",
  path: "/links",
  heading: (row) => row.id,
};

const nodes: Record<Ref, RecordNode<any, Viewer, Ref>> = {
  org: orgNode,
  clinic: clinicNode,
  booking: bookingNode,
  hoursDay: hoursDayNode,
  note: noteNode,
  link: linkNode,
};

const nodeOf = (ref: Ref) => nodes[ref];
const refOfPath = (path: string): Ref | undefined =>
  (Object.keys(nodes) as Ref[]).find((ref) => nodes[ref].path === path);

const emptyLookup: Lookup<Ref> = () => undefined;
const admin: Viewer = { id: "u-admin", role: "admin" };
const staff: Viewer = { id: "u-staff", role: "staff" };

describe("Invariant 1: buildCreatePayload locked fixed values always win", () => {
  it("applies defaults -> mapped -> fixed so fixed overwrites defaults and user edits", () => {
    const payload = buildCreatePayload({
      defaults: {
        clinicId: "default-clinic",
        status: "draft",
        priority: "normal",
      },
      mapped: {
        clinicId: "tampered-clinic",
        status: "cancelled",
        title: "Morning shift",
        extraField: "keep-when-unfiltered",
      },
      fixed: {
        clinicId: "locked-clinic",
        status: "urgent",
        parentId: null,
        archived: false,
        retries: 0,
      },
    });

    expect(payload).toEqual({
      clinicId: "locked-clinic",
      status: "urgent",
      priority: "normal",
      title: "Morning shift",
      extraField: "keep-when-unfiltered",
      parentId: null,
      archived: false,
      retries: 0,
    });
  });

  it("strips unknown keys when allowedKeys is provided while preserving locked fixed values", () => {
    const payload = buildCreatePayload({
      defaults: { clinicId: "c-default", internalOnly: true },
      mapped: { clinicId: "c-edited", title: "Shift", unknownDraftKey: 123 },
      fixed: { clinicId: "c-locked", secretExtra: "drop-me" },
      allowedKeys: ["clinicId", "title"],
    });

    expect(payload).toEqual({
      clinicId: "c-locked",
      title: "Shift",
    });
    expect("unknownDraftKey" in payload).toBe(false);
    expect("internalOnly" in payload).toBe(false);
    expect("secretExtra" in payload).toBe(false);
  });

  it("ignores undefined keys in mapped and fixed without erasing defaults, while preserving null", () => {
    const payload = buildCreatePayload({
      defaults: { status: "draft", clinicId: "c-default", ownerId: "u-1" },
      mapped: { status: undefined, clinicId: "c-edited", ownerId: null },
      fixed: { clinicId: "c-locked", status: undefined, archivedAt: null },
    });

    expect(payload).toEqual({
      status: "draft",
      clinicId: "c-locked",
      ownerId: null,
      archivedAt: null,
    });
  });
});

describe("Invariant 2: relationshipCriteria unifies hub count and child page criteria", () => {
  it("merges child defaultCriteria with relationship where, letting parent where win", () => {
    const clinic: Clinic = { id: "clinic1", orgId: "org1", name: "Downtown" };

    const bookingsScope = relationshipScope(
      clinicNode,
      "bookings",
      clinic,
      admin,
      nodeOf,
    )!;
    const expectedBookings = {
      status: ["open", "confirmed"],
      archived: false,
      clinicIds: ["clinic1"],
    };
    expect(relationshipCriteria(bookingNode, bookingsScope.where)).toEqual(
      expectedBookings,
    );
    expect(bookingsScope.criteria).toEqual(expectedBookings);

    // Parent relationship overriding a default criterion (status: ["urgent"])
    const urgentScope = relationshipScope(
      clinicNode,
      "urgent-bookings",
      clinic,
      admin,
      nodeOf,
    )!;
    expect(urgentScope.criteria).toEqual({
      status: ["urgent"],
      archived: false,
      clinicIds: ["clinic1"],
    });
  });

  it("merges nested where objects cleanly without clobbering sibling defaults", () => {
    const nestedChild: Pick<RecordNode<Row, Viewer, Ref>, "defaultCriteria"> = {
      defaultCriteria: {
        limit: 50,
        where: { intakeStatus: ["active"], deleted: false },
      },
    };
    expect(
      relationshipCriteria(nestedChild, {
        entityType: "project",
        where: { projectId: ["p-1"], intakeStatus: ["rejected"] },
      }),
    ).toEqual({
      limit: 50,
      entityType: "project",
      where: {
        intakeStatus: ["rejected"],
        deleted: false,
        projectId: ["p-1"],
      },
    });
  });
});

describe("Invariant 4: stale, forged, hidden, or malformed via is ignored", () => {
  const org: Org = { id: "org1", name: "North Health" };
  const clinic1: Clinic = { id: "clinic1", orgId: "org1", name: "Downtown" };
  const clinic2: Clinic = { id: "clinic2", orgId: "org1", name: "Uptown" };
  const booking: Booking = {
    id: "b1",
    clinicId: "clinic1",
    professionalId: "prof1",
    status: "open",
    title: "Shift A",
  };
  const rows: Record<string, Row | null> = {
    org1: org,
    clinic1,
    clinic2,
    b1: booking,
  };

  it("uses valid in-scope via when parent exists and relationship is visible", () => {
    const urgentBooking: Booking = { ...booking, status: "urgent" };
    const viaToken = formatVia(clinicNode, clinic1.id, "urgentBookings");
    expect(viaToken).toBe("clinics.clinic1.urgent-bookings");
    const parsed = parseVia(viaToken, { refOfPath, isValidId });
    expect(parsed).toEqual({
      ref: "clinic",
      id: "clinic1",
      rel: "urgent-bookings",
    });

    const result = buildBreadcrumbs({
      node: bookingNode,
      row: urgentBooking,
      via: parsed,
      query: "?q=morning",
      viewer: staff,
      lookup: emptyLookup,
      nodeOf,
      find: (_ref, id) => rows[id],
    });
    expect(result.crumbs).toEqual([
      { label: "Organizations", href: "/orgs" },
      { label: "North Health", href: "/orgs/org1" },
      { label: "Downtown", href: "/clinics/clinic1" },
      {
        label: "Urgent bookings",
        href: "/clinics/clinic1/urgent-bookings?q=morning",
      },
    ]);
  });

  it("ignores forged via when row fails isInScope (wrong clinic or wrong status)", () => {
    // Booking belongs to clinic1 with status "open", forged via says clinic2/bookings
    const forgedClinic = parseVia("clinics.clinic2.bookings", {
      refOfPath,
      isValidId,
    });
    const res1 = buildBreadcrumbs({
      node: bookingNode,
      row: booking,
      via: forgedClinic,
      viewer: admin,
      lookup: emptyLookup,
      nodeOf,
      find: (_ref, id) => rows[id],
    });
    // Falls back to booking's own parent (clinic1 -> Bookings), NOT clinic2!
    expect(res1.crumbs.map((c) => c.label)).toEqual([
      "Organizations",
      "North Health",
      "Downtown",
      "Bookings",
    ]);

    // Booking status is "open", forged via says clinic1/urgent-bookings
    const forgedStatus = parseVia("clinics.clinic1.urgent-bookings", {
      refOfPath,
      isValidId,
    });
    const res2 = buildBreadcrumbs({
      node: bookingNode,
      row: booking,
      via: forgedStatus,
      viewer: admin,
      lookup: emptyLookup,
      nodeOf,
      find: (_ref, id) => rows[id],
    });
    expect(res2.crumbs.at(-1)?.label).toBe("Bookings");
  });

  it("ignores stale via when via parent is missing (null) or relationship is hidden", () => {
    const missingParentVia = parseVia("clinics.clinic999.bookings", {
      refOfPath,
      isValidId,
    });
    const resMissing = buildBreadcrumbs({
      node: bookingNode,
      row: booking,
      via: missingParentVia,
      viewer: admin,
      lookup: emptyLookup,
      nodeOf,
      find: (_ref, id) => (id === "clinic999" ? null : rows[id]),
    });
    expect(resMissing.crumbs.map((c) => c.label)).toEqual([
      "Organizations",
      "North Health",
      "Downtown",
      "Bookings",
    ]);

    // pay-statements is admin-only; staff viewer cannot use it via ?via=
    const billedBooking: Booking = { ...booking, status: "billed" };
    const hiddenVia = parseVia("clinics.clinic1.pay-statements", {
      refOfPath,
      isValidId,
    });
    const resHidden = buildBreadcrumbs({
      node: bookingNode,
      row: billedBooking,
      via: hiddenVia,
      viewer: staff,
      lookup: emptyLookup,
      nodeOf,
      find: (_ref, id) => rows[id],
    });
    expect(resHidden.crumbs.at(-1)?.label).toBe("Bookings");
  });

  it("rejects malformed via strings and invalid IDs", () => {
    for (const bad of [
      undefined,
      "",
      "clinics",
      "clinics.clinic1",
      "clinics.clinic1.bookings.extra",
      "unknown.clinic1.bookings",
      "clinics.clinic1.InvalidSlug",
      "hours.not-a-composite-id.bookings",
      "clinics.%E0%A4%A.bookings",
      ["clinics.clinic1.bookings"],
    ]) {
      expect(
        parseVia(bad, { refOfPath, isValidId }),
        String(bad),
      ).toBeUndefined();
    }
  });

  it("fails closed on uncheckable criteria in isInScope and checks entity pairs", () => {
    const link: LinkRow = {
      id: "l1",
      fromType: "booking",
      fromId: "b1",
      toType: "clinic",
      toId: "clinic1",
    };
    expect(
      isInScope(linkNode, { entityType: "booking", entityId: "b1" }, link),
    ).toBe(true);
    expect(
      isInScope(linkNode, { entityType: "clinic", entityId: "clinic1" }, link),
    ).toBe(true);
    expect(
      isInScope(linkNode, { entityType: "clinic", entityId: "clinic2" }, link),
    ).toBe(false);
    expect(isInScope(linkNode, { onlyMine: true }, link)).toBe(false);
    expect(isInScope(linkNode, { fromId: undefined }, link)).toBe(false);
    expect(isInScope(linkNode, { entityType: undefined }, link)).toBe(false);
    expect(isInScope(linkNode, { where: { fromId: undefined } }, link)).toBe(
      false,
    );
  });
});

describe("Invariant 5: composite IDs work cleanly across core helpers", () => {
  it("handles composite IDs like 2027-01-01_clinic1_prof1 in hrefs, via, and breadcrumbs", () => {
    const hoursDay: HoursDay = {
      id: compositeId,
      clinicId: "clinic1",
      professionalId: "prof1",
      date: "2027-01-01",
    };
    const booking: Booking = {
      id: "b1",
      clinicId: "clinic1",
      professionalId: "prof1",
      hoursDayId: compositeId,
      status: "open",
      title: "Morning shift",
    };
    const clinic: Clinic = { id: "clinic1", orgId: "org1", name: "Downtown" };
    const org: Org = { id: "org1", name: "North Health" };

    expect(recordHref(hoursDayNode, compositeId)).toBe(`/hours/${compositeId}`);
    expect(relationshipHref(hoursDayNode, compositeId, "bookings")).toBe(
      `/hours/${compositeId}/bookings`,
    );

    const viaToken = formatVia(hoursDayNode, compositeId, "bookings");
    expect(viaToken).toBe(`hours.${compositeId}.bookings`);
    expect(parseVia(viaToken, { refOfPath, isValidId })).toEqual({
      ref: "hoursDay",
      id: compositeId,
      rel: "bookings",
    });

    const rows: Record<string, Row> = {
      org1: org,
      clinic1: clinic,
      [compositeId]: hoursDay,
    };
    const trail = buildBreadcrumbs({
      node: bookingNode,
      row: booking,
      viewer: admin,
      lookup: emptyLookup,
      nodeOf,
      find: (_ref, id) => rows[id],
    });
    expect(trail.crumbs).toEqual([
      { label: "Organizations", href: "/orgs" },
      { label: "North Health", href: "/orgs/org1" },
      { label: "Downtown", href: "/clinics/clinic1" },
      { label: "2027-01-01 (clinic1)", href: `/hours/${compositeId}` },
      { label: "Bookings", href: `/hours/${compositeId}/bookings` },
    ]);
  });

  it("safely encodes and decodes IDs containing dots in via tokens", () => {
    const dottedId = "2027.01.01_c1";
    const token = formatVia(clinicNode, dottedId, "bookings");
    expect(token.split(".")).toHaveLength(3);
    expect(parseVia(token, { refOfPath, isValidId: () => true })).toEqual({
      ref: "clinic",
      id: dottedId,
      rel: "bookings",
    });
  });
});

describe("Invariant 6: 3-parent limit, cycle guard, trimTrail, and fitBreadcrumbs", () => {
  it("caps upward traversal at MAX_BREADCRUMB_PARENTS (3) even for deeper chains", () => {
    expect(MAX_BREADCRUMB_PARENTS).toBe(3);
    const org: Org = { id: "org1", name: "North Health" };
    const clinic: Clinic = { id: "clinic1", orgId: "org1", name: "Downtown" };
    const hoursDay: HoursDay = {
      id: compositeId,
      clinicId: "clinic1",
      professionalId: "prof1",
      date: "2027-01-01",
    };
    const booking: Booking = {
      id: "b1",
      clinicId: "clinic1",
      professionalId: "prof1",
      hoursDayId: compositeId,
      status: "open",
      title: "Morning shift",
    };
    const note: Note = { id: "n1", bookingId: "b1", body: "Check entry" };

    // Chain is 4 parents deep: note -> booking -> hoursDay -> clinic -> org
    const rows: Record<string, Row> = {
      org1: org,
      clinic1: clinic,
      [compositeId]: hoursDay,
      b1: booking,
    };
    const result = buildBreadcrumbs({
      node: noteNode,
      row: note,
      viewer: admin,
      lookup: emptyLookup,
      nodeOf,
      find: (_ref, id) => rows[id],
    });

    // Only 3 parents walked (booking, hoursDay, clinic); org is NOT walked.
    expect(result.crumbs.map((c) => c.label)).toEqual([
      "Clinics",
      "Downtown",
      "2027-01-01 (clinic1)",
      "Morning shift",
      "Notes",
    ]);
    expect(result.missing).toBeUndefined();
  });

  it("prevents infinite loops on direct self-cycles and mutual 2-cycles", () => {
    type LoopRow = Row & { parentId: string; name: string };
    const selfNode: RecordNode<LoopRow, Viewer, "loop"> = {
      ref: "loop",
      title: "Loops",
      path: "/loops",
      heading: (r) => r.name,
      parent: (r) => ({ ref: "loop", id: r.parentId, rel: "children" }),
    };

    // Direct self-cycle: a -> a
    const rowA: LoopRow = { id: "a", parentId: "a", name: "Node A" };
    const selfResult = buildBreadcrumbs({
      node: selfNode,
      row: rowA,
      viewer: admin,
      lookup: () => undefined,
      nodeOf: () => selfNode,
      find: () => rowA,
    });
    expect(selfResult.crumbs).toEqual([{ label: "Loops", href: "/loops" }]);

    // Mutual 2-cycle: a -> b -> a
    const rowA2: LoopRow = { id: "a", parentId: "b", name: "Node A" };
    const rowB2: LoopRow = { id: "b", parentId: "a", name: "Node B" };
    const cycleResult = buildBreadcrumbs({
      node: selfNode,
      row: rowA2,
      viewer: admin,
      lookup: () => undefined,
      nodeOf: () => selfNode,
      find: (_ref, id) => (id === "a" ? rowA2 : rowB2),
    });
    expect(cycleResult.crumbs.map((c) => c.label)).toEqual([
      "Loops",
      "Node B",
      "Loops",
    ]);
  });

  it("supports trimTrail and fitBreadcrumbs", () => {
    const org: Org = { id: "org1", name: "North Health" };
    const clinic: Clinic = { id: "clinic1", orgId: "org1", name: "Downtown" };
    const singleOrgStaff: Viewer = {
      id: "u1",
      role: "staff",
      onlyOrgId: "org1",
    };

    const trimmed = buildBreadcrumbs({
      node: clinicNode,
      row: clinic,
      viewer: singleOrgStaff,
      lookup: emptyLookup,
      nodeOf,
      find: (_ref, id) => (id === "org1" ? org : null),
      trimTrail: (crumbs, viewer) =>
        viewer?.onlyOrgId && crumbs[0]?.href === "/orgs"
          ? crumbs.slice(1)
          : crumbs,
    });
    expect(trimmed.crumbs.map((c) => c.label)).toEqual([
      "North Health",
      "Clinics",
    ]);

    const longCrumbs = [
      { label: "Organizations", href: "/orgs" },
      { label: "Very Long Regional Healthcare Organization", href: "/orgs/1" },
      { label: "Downtown Clinic", href: "/clinics/1" },
      { label: "Bookings", href: "/clinics/1/bookings" },
    ];
    expect(fitBreadcrumbs(longCrumbs, 1000)).toEqual(longCrumbs);
    expect(fitBreadcrumbs(longCrumbs, 50).map((c) => c.label)).toEqual([
      "Organizations",
      "…",
      "Bookings",
    ]);
  });
});

describe("Core utilities: slugs, grouping, panels, and scoped params", () => {
  it("converts keys to kebab-case and finds relationships by slug", () => {
    expect(relationshipSlug("payStatements")).toBe("pay-statements");
    expect(relationshipSlug("safetyRoleAssignments")).toBe(
      "safety-role-assignments",
    );
    expect(relationshipSlug("SMSDeliveries")).toBe("sms-deliveries");
    expect(relationshipSlug("pay_statements")).toBe("pay-statements");
    expect(relatedBySlug(clinicNode, "pay-statements")?.key).toBe(
      "payStatements",
    );
    expect(relatedBySlug(clinicNode, "payStatements")).toBeUndefined();
  });

  it("groups relationships and panels in declaration order with defaults", () => {
    const clinic: Clinic = { id: "clinic1", orgId: "org1", name: "Downtown" };
    const scopes = visibleRelationships(clinicNode, clinic, admin, nodeOf);
    expect(
      groupRelationships(scopes).map((g) => [
        g.title,
        g.scopes.map((s) => s.spec.key),
      ]),
    ).toEqual([
      ["Operations", ["bookings", "urgentBookings"]],
      ["Finance", ["payStatements"]],
      ["Related", ["hoursDays"]],
    ]);

    const panels = visiblePanels(clinicNode, "page", clinic, admin);
    expect(
      groupPanels(panels).map((g) => [g.title, g.panels.map((p) => p.key)]),
    ).toEqual([["Finance", ["billingSummary"]]]);
    expect(visiblePanels(clinicNode, "page", clinic, staff)).toEqual([]);
  });

  it("strips scoped route params and formats remaining query params", () => {
    const clean = stripScopedParams({
      id: "clinic1",
      rel: "bookings",
      via: "clinics.clinic1.bookings",
      status: "open",
      q: "morning",
      empty: undefined,
    });
    expect(clean).toEqual({
      status: "open",
      q: "morning",
      empty: undefined,
    });
    expect(formatQueryParams(clean)).toBe("?status=open&q=morning");
    expect(formatQueryParams({})).toBe("");
  });

  it("threads lookup into 3-argument relationship and panel predicates while keeping 2-argument rules valid", () => {
    const org: Org = { id: "org1", name: "Enterprise Org" };
    const clinic: Clinic = { id: "clinic1", orgId: "org1", name: "Downtown" };
    const standingNode: RecordNode<Clinic, Viewer, Ref> = {
      ...clinicNode,
      related: [
        ...(clinicNode.related ?? []),
        {
          key: "enterpriseReports",
          title: "Enterprise reports",
          to: "booking",
          where: (row) => ({ clinicIds: [row.id] }),
          visible: (row, _viewer, lookup) =>
            (lookup("org", row.orgId) as Org | undefined)?.name ===
            "Enterprise Org",
          canCreate: (row, viewer, lookup) =>
            viewer?.role === "staff" && Boolean(lookup("org", row.orgId)),
        },
      ],
      panels: [
        ...(clinicNode.panels ?? []),
        {
          key: "standingPanel",
          title: "Standing panel",
          placement: "page",
          visible: (row, _viewer, lookup) => Boolean(lookup("org", row.orgId)),
          Component: "StandingPanel",
        },
      ],
    };

    const withOrg: Lookup<Ref> = (ref, id) =>
      ref === "org" && id === "org1" ? org : undefined;

    expect(
      relationshipScope(
        standingNode,
        "enterprise-reports",
        clinic,
        staff,
        nodeOf,
        emptyLookup,
      ),
    ).toBeUndefined();

    const scope = relationshipScope(
      standingNode,
      "enterprise-reports",
      clinic,
      staff,
      nodeOf,
      withOrg,
    );
    expect(scope?.spec.key).toBe("enterpriseReports");
    expect(scope?.canCreate).toBe(true);

    expect(
      visiblePanels(standingNode, "page", clinic, staff, emptyLookup),
    ).toEqual([]);
    expect(
      visiblePanels(standingNode, "page", clinic, staff, withOrg).map(
        (p) => p.key,
      ),
    ).toEqual(["standingPanel"]);
  });

  it("preserves attached lookup helper methods inside buildBreadcrumbs for via and own-parent scopes", () => {
    type GroupLookup = Lookup<Ref> & {
      hasGroup: (clinicId: string, groupId: string) => boolean;
    };

    const org: Org = { id: "org1", name: "North Health" };
    const clinic: Clinic = { id: "clinic1", orgId: "org1", name: "Downtown" };
    const booking: Booking = {
      id: "b1",
      clinicId: "clinic1",
      professionalId: "prof1",
      status: "billed",
      title: "Shift B",
    };

    const clinicWithGroup: RecordNode<Clinic, Viewer, Ref, GroupLookup> = {
      ref: "clinic",
      title: "Clinics",
      path: "/clinics",
      heading: (row) => row.name,
      parent: (row) => ({ ref: "org", id: row.orgId, rel: "clinics" }),
      related: [
        {
          key: "bookings",
          title: "Bookings",
          to: "booking",
          where: (row) => ({ clinicIds: [row.id] }),
        },
        {
          key: "groupBilling",
          title: "Group billing",
          to: "booking",
          where: (row) => ({ clinicIds: [row.id], status: ["billed"] }),
          // Uses attached helper method on lookup with zero manual annotations
          visible: (row, _viewer, lookup) =>
            lookup.hasGroup(row.id, "finance-group"),
        },
      ],
    };

    const orgTyped: RecordNode<Org, Viewer, Ref, GroupLookup> = {
      ref: "org",
      title: "Organizations",
      path: "/orgs",
      heading: (row) => row.name,
    };
    const bookingTyped: RecordNode<Booking, Viewer, Ref, GroupLookup> = {
      ref: "booking",
      title: "Bookings",
      path: "/bookings",
      heading: (row) => row.title,
      parent: (row) => ({ ref: "clinic", id: row.clinicId, rel: "bookings" }),
    };

    const typedNodes: Partial<
      Record<Ref, RecordNode<any, Viewer, Ref, GroupLookup>>
    > = {
      org: orgTyped,
      clinic: clinicWithGroup,
      booking: bookingTyped,
    };
    const lookupWithGroup: GroupLookup = Object.assign(
      ((_ref: Ref, _id: string) => undefined) as Lookup<Ref>,
      {
        hasGroup: (clinicId: string, groupId: string) =>
          clinicId === "clinic1" && groupId === "finance-group",
      },
    );
    const lookupWithoutGroup: GroupLookup = Object.assign(
      ((_ref: Ref, _id: string) => undefined) as Lookup<Ref>,
      { hasGroup: () => false },
    );

    const viaLink = {
      ref: "clinic" as const,
      id: "clinic1",
      rel: "group-billing",
    };
    const rows: Record<string, Row> = { org1: org, clinic1: clinic };

    // Attached lookup helper grants visibility -> via breadcrumb keeps the scoped child route
    const allowed = buildBreadcrumbs({
      node: bookingTyped,
      row: booking,
      via: viaLink,
      viewer: staff,
      lookup: lookupWithGroup,
      nodeOf: (ref) => typedNodes[ref],
      find: (_ref, id) => rows[id],
    });
    expect(allowed.crumbs.at(-1)).toEqual({
      label: "Group billing",
      href: "/clinics/clinic1/group-billing",
    });

    // Attached lookup helper denies visibility -> via is ignored and falls back to Bookings
    const denied = buildBreadcrumbs({
      node: bookingTyped,
      row: booking,
      via: viaLink,
      viewer: staff,
      lookup: lookupWithoutGroup,
      nodeOf: (ref) => typedNodes[ref],
      find: (_ref, id) => rows[id],
    });
    expect(denied.crumbs.at(-1)).toEqual({
      label: "Bookings",
      href: "/clinics/clinic1/bookings",
    });
  });

  it("forwards extra arguments to custom lookup functions inside buildBreadcrumbs", () => {
    type ScopedLookup = Lookup<Ref> & {
      (ref: Ref, id: string, tenantId?: string): Row | undefined;
      hasAccess: (tenantId: string) => boolean;
    };

    const seenCalls: Array<[Ref, string, string | undefined]> = [];
    const org: Org = { id: "org1", name: "Tenant Org" };
    const clinic: Clinic = { id: "clinic1", orgId: "org1", name: "Downtown" };
    const booking: Booking = {
      id: "b1",
      clinicId: "clinic1",
      professionalId: "prof1",
      status: "open",
      title: "Morning shift",
    };

    const scopedLookup: ScopedLookup = Object.assign(
      (ref: Ref, id: string, tenantId?: string) => {
        seenCalls.push([ref, id, tenantId]);
        if (ref === "org" && id === "org1" && tenantId === "tenant-42") {
          return org;
        }
        return undefined;
      },
      { hasAccess: (tenantId: string) => tenantId === "tenant-42" },
    );

    const clinicScoped: RecordNode<Clinic, Viewer, Ref, ScopedLookup> = {
      ref: "clinic",
      title: "Clinics",
      path: "/clinics",
      heading: (row, lookup) => {
        const tenantOrg = lookup("org", row.orgId, "tenant-42") as
          Org | undefined;
        return tenantOrg ? `${tenantOrg.name} · ${row.name}` : row.name;
      },
      related: [
        {
          key: "bookings",
          title: "Bookings",
          to: "booking",
          where: (row) => ({ clinicIds: [row.id] }),
          visible: (row, _viewer, lookup) =>
            lookup.hasAccess("tenant-42") &&
            Boolean(lookup("org", row.orgId, "tenant-42")),
        },
      ],
    };

    const bookingScoped: RecordNode<Booking, Viewer, Ref, ScopedLookup> = {
      ref: "booking",
      title: "Bookings",
      path: "/bookings",
      heading: (row) => row.title,
      parent: (row) => ({ ref: "clinic", id: row.clinicId, rel: "bookings" }),
    };

    const scopedNodes: Partial<
      Record<Ref, RecordNode<any, Viewer, Ref, ScopedLookup>>
    > = {
      clinic: clinicScoped,
      booking: bookingScoped,
    };

    const result = buildBreadcrumbs({
      node: bookingScoped,
      row: booking,
      viewer: staff,
      lookup: scopedLookup,
      nodeOf: (ref) => scopedNodes[ref],
      find: (_ref, id) => (id === "clinic1" ? clinic : null),
    });

    expect(result.crumbs).toEqual([
      { label: "Clinics", href: "/clinics" },
      { label: "Tenant Org · Downtown", href: "/clinics/clinic1" },
      { label: "Bookings", href: "/clinics/clinic1/bookings" },
    ]);
    expect(seenCalls).toContainEqual(["org", "org1", "tenant-42"]);
  });
});
