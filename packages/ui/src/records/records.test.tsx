// @vitest-environment happy-dom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import Calendar from "lucide-react-native/icons/calendar";
import {
  act,
  useState,
  type ComponentType,
  type FC,
  type ReactNode,
} from "react";
import { Platform, View } from "react-native";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Button } from "../components/Button";
import { Text } from "../components/Text";
import { UIProvider } from "../theme/UIProvider";
import {
  getRole,
  getTestId,
  queryRole,
  queryTestId,
  wait,
} from "../testing/queries";
import { press, render } from "../testing/render";
import {
  createRecordEngine,
  formatVia,
  relationshipCriteria,
  type Criteria,
  type Crumb,
  type Lookup,
  type RecordAdapter,
  type RecordNode,
  type Row,
  type ScopedListProps,
} from "./index";

type Viewer = { id: string; isAdmin: boolean };
type Ref = "org" | "clinic" | "booking" | "hoursDay" | "note";

type Org = Row & { name: string };
type Clinic = Row & { orgId: string; name: string; restricted?: boolean };
type HoursDay = Row & {
  clinicId: string;
  professionalId: string;
  date: string;
};
type Booking = Row & {
  clinicId: string;
  professionalId: string;
  hoursDayId?: string;
  status: string;
  title: string;
};
type Note = Row & { bookingId: string; text: string };

const compositeId = "2027-01-01_clinic1_prof1";

const settleQueries = async (queryClient: QueryClient) => {
  for (let i = 0; i < 20; i++) {
    await wait(10);
    if (queryClient.isFetching() === 0) {
      await wait(10);
      if (queryClient.isFetching() === 0) return;
    }
  }
};

const makeHarness = (overrides?: {
  viewer?: Viewer | undefined;
  params?: Record<string, string | undefined>;
  records?: Record<string, Row | null>;
  counts?: Record<string, number | Error>;
  canGoBack?: boolean;
}) => {
  const viewer =
    overrides && "viewer" in overrides
      ? overrides.viewer
      : { id: "u1", isAdmin: true };
  let params = overrides?.params ?? {};
  const records: Record<
    string,
    Org | Clinic | HoursDay | Booking | Note | Row | null
  > = {
    "org:org1": { id: "org1", name: "North Health" } satisfies Org,
    "clinic:clinic1": {
      id: "clinic1",
      orgId: "org1",
      name: "Downtown Clinic",
    } satisfies Clinic,
    "clinic:secret": {
      id: "secret",
      orgId: "org1",
      name: "Secret Clinic",
      restricted: true,
    } satisfies Clinic,
    [`hoursDay:${compositeId}`]: {
      id: compositeId,
      clinicId: "clinic1",
      professionalId: "prof1",
      date: "2027-01-01",
    } satisfies HoursDay,
    "booking:b1": {
      id: "b1",
      clinicId: "clinic1",
      professionalId: "prof1",
      hoursDayId: compositeId,
      status: "open",
      title: "Morning Shift",
    } satisfies Booking,
    "note:n1": {
      id: "n1",
      bookingId: "b1",
      text: "Bring badge",
    } satisfies Note,
    ...overrides?.records,
  };

  const countQueriesSeen: Array<{ ref: Ref; criteria: Criteria }> = [];
  const listCalls: Array<ScopedListProps<Row> & { ref_: Ref }> = [];
  const calendarCalls: Array<ScopedListProps<Clinic>> = [];
  const panelCalls: Array<{ row: Clinic; viewer: Viewer | undefined }> = [];

  const router = {
    push: vi.fn(),
    replace: vi.fn(),
    back: vi.fn(),
    canGoBack: vi.fn(() => overrides?.canGoBack ?? false),
    useParams: () => params,
  };

  const CalendarView = (props: ScopedListProps<Clinic>) => {
    calendarCalls.push(props);
    return (
      <View testID="custom-calendar-view">
        <Text>{`Calendar: ${props.title} (${props.parent.name})`}</Text>
      </View>
    );
  };

  const AuditPanel = (props: { row: Clinic; viewer: Viewer | undefined }) => {
    panelCalls.push(props);
    return (
      <View testID="audit-panel-body">
        <Text>{`Audit for ${props.row.name}`}</Text>
      </View>
    );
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
        where: (row) => ({ orgId: row.id }),
      },
    ],
  };

  const clinicNode: RecordNode<Clinic, Viewer, Ref> = {
    ref: "clinic",
    title: "Clinics",
    path: "/clinics",
    heading: (row) => row.name,
    parent: (row) => ({ ref: "org", id: row.orgId, rel: "clinics" }),
    visible: (row, currentViewer) =>
      !row.restricted || Boolean(currentViewer?.isAdmin),
    related: [
      {
        key: "bookings",
        title: "Bookings",
        to: "booking",
        group: "Operations",
        where: (row) => ({ clinicIds: [row.id] }),
        fixed: (row) => ({ clinicId: row.id }),
        initial: () => ({ status: "open" }),
        canCreate: (_row, v) => Boolean(v?.isAdmin),
      },
      {
        key: "calendar",
        title: "Schedule calendar",
        to: "booking",
        group: "Operations",
        icon: Calendar,
        count: false,
        where: (row) => ({ clinicIds: [row.id] }),
        View: CalendarView,
      },
      {
        key: "payStatements",
        title: "Pay statements",
        to: "booking",
        group: "Finance",
        where: (row) => ({ clinicIds: [row.id], status: ["billed"] }),
        visible: (_row, v) => Boolean(v?.isAdmin),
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
        key: "auditSummary",
        title: "Audit summary",
        placement: "page",
        group: "Compliance",
        visible: (_row, v) => Boolean(v?.isAdmin),
        Component: AuditPanel,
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
    heading: (row) => `${row.date} · ${row.clinicId}`,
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
    heading: (row) => row.text,
    parent: (row) => ({ ref: "booking", id: row.bookingId, rel: "notes" }),
  };

  const List = (props: ScopedListProps<Row> & { ref_: Ref }) => {
    listCalls.push(props);
    return (
      <View testID="adapter-list">
        <Text>{`${props.title} [${props.ref_}]`}</Text>
      </View>
    );
  };

  const adapter: RecordAdapter<Viewer, Ref> = {
    useViewer: () => viewer,
    nodes: {
      org: orgNode,
      clinic: clinicNode,
      booking: bookingNode,
      hoursDay: hoursDayNode,
      note: noteNode,
    },
    recordQuery: (ref, id) => ({
      queryKey: ["record", ref, id],
      queryFn: async () => records[`${ref}:${id}`] ?? null,
    }),
    countQuery: (ref, criteria) => {
      countQueriesSeen.push({ ref, criteria });
      const key = `${ref}:${JSON.stringify(criteria)}`;
      return {
        queryKey: ["count", ref, criteria],
        queryFn: async () => {
          const configured =
            overrides?.counts?.[key] ?? overrides?.counts?.[ref];
          if (configured instanceof Error) throw configured;
          return configured ?? 42;
        },
        retry: false,
      };
    },
    useLookup: () => ({ lookup: () => undefined, pending: false }),
    router,
    isValidId: (ref, id) =>
      ref === "hoursDay"
        ? /^\d{4}-\d{2}-\d{2}_[a-z0-9-]+_[a-z0-9-]+$/i.test(id)
        : /^[a-z0-9-]+$/i.test(id),
    List,
  };

  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  const engine = createRecordEngine(adapter);

  const wrap = (node: ReactNode) => (
    <QueryClientProvider client={queryClient}>
      <UIProvider reducedMotion>{node}</UIProvider>
    </QueryClientProvider>
  );

  return {
    adapter,
    engine,
    queryClient,
    router,
    countQueriesSeen,
    listCalls,
    calendarCalls,
    panelCalls,
    records,
    wrap,
    setParams: (next: Record<string, string | undefined>) => {
      params = next;
    },
  };
};

afterEach(() => {
  Platform.OS = "web";
  vi.restoreAllMocks();
});

describe("RelationshipList and useRelationshipCounts", () => {
  it("emits real href links on web, preserves modifier/middle clicks, fills counts, hides failed counts, skips count: false", async () => {
    const failedCriteria = relationshipCriteria(
      { defaultCriteria: { status: ["open", "confirmed"], archived: false } },
      { clinicIds: ["clinic1"], status: ["billed"] },
    );
    const h = makeHarness({
      counts: {
        [`booking:${JSON.stringify(failedCriteria)}`]: new Error(
          "Count failed",
        ),
        booking: 14,
        hoursDay: 3,
      },
    });
    const clinic = h.records["clinic:clinic1"] as Clinic;

    render(h.wrap(<h.engine.RelationshipList from="clinic" row={clinic} />));
    await wait(30);

    // Bookings row has real <a href> and resolved count 14
    const bookingsLink = getRole("link", "Bookings, 14");
    expect(bookingsLink.tagName).toBe("A");
    expect(bookingsLink.getAttribute("href")).toBe("/clinics/clinic1/bookings");

    // Failed count hides number without hiding the row
    const payStatementsLink = getRole("link", "Pay statements");
    expect(payStatementsLink.tagName).toBe("A");
    expect(payStatementsLink.getAttribute("href")).toBe(
      "/clinics/clinic1/pay-statements",
    );

    // count: false relationship ("calendar") is rendered as a link and NOT counted
    const calendarLink = getRole("link", "Schedule calendar");
    expect(calendarLink.getAttribute("href")).toBe("/clinics/clinic1/calendar");
    // Only bookings, payStatements, and hoursDays should have been counted (not calendar)
    const countedBookings = h.countQueriesSeen.filter(
      (q) => q.ref === "booking",
    );
    expect(
      countedBookings.some(
        (q) =>
          JSON.stringify(q.criteria) ===
          JSON.stringify({
            status: ["open", "confirmed"],
            archived: false,
            clinicIds: ["clinic1"],
          }),
      ),
    ).toBe(true);

    // Page panel appears as a link row too
    const panelLink = getRole("link", "Audit summary");
    expect(panelLink.getAttribute("href")).toBe(
      "/clinics/clinic1/audit-summary",
    );

    // Normal left-click calls preventDefault + router.push
    const normalClick = new MouseEvent("click", {
      bubbles: true,
      cancelable: true,
      button: 0,
    });
    act(() => {
      bookingsLink.dispatchEvent(normalClick);
    });
    expect(normalClick.defaultPrevented).toBe(true);
    expect(h.router.push).toHaveBeenCalledExactlyOnceWith(
      "/clinics/clinic1/bookings",
    );

    // Modified and middle/right clicks do NOT call router.push or preventDefault
    h.router.push.mockClear();
    for (const init of [
      { ctrlKey: true },
      { metaKey: true },
      { shiftKey: true },
      { button: 1 },
      { button: 2 },
    ]) {
      const ev = new MouseEvent("click", {
        bubbles: true,
        cancelable: true,
        ...init,
      });
      act(() => {
        bookingsLink.dispatchEvent(ev);
      });
      expect(ev.defaultPrevented).toBe(false);
    }
    expect(h.router.push).not.toHaveBeenCalled();
  });

  it("filters relationships and panels by viewer visibility", async () => {
    const h = makeHarness({ viewer: { id: "u2", isAdmin: false } });
    const clinic = h.records["clinic:clinic1"] as Clinic;

    render(h.wrap(<h.engine.RelationshipList from="clinic" row={clinic} />));
    await wait(20);

    expect(queryRole("link", "Bookings, 42")).toBeDefined();
    expect(queryRole("link", "Pay statements")).toBeUndefined();
    expect(queryRole("link", "Audit summary")).toBeUndefined();
  });
});

describe("RelationshipPage invariants", () => {
  it("renders the exact same not-found state for missing parent, hidden parent, missing relationship, hidden relationship, and invalid ID", async () => {
    const captureNotFound = async (
      props: { from: Ref; id: string; rel: string },
      viewer: Viewer,
    ) => {
      const h = makeHarness({ viewer });
      const view = render(h.wrap(<h.engine.RelationshipPage {...props} />));
      await wait(30);
      const html = getTestId("relationship-page-not-found").innerHTML;
      const text = getTestId("relationship-page-not-found").textContent;
      view.rerender(null);
      return { html, text };
    };

    const staff: Viewer = { id: "u-staff", isAdmin: false };
    const missingParent = await captureNotFound(
      { from: "clinic", id: "does-not-exist", rel: "bookings" },
      staff,
    );
    const hiddenParent = await captureNotFound(
      { from: "clinic", id: "secret", rel: "bookings" },
      staff,
    );
    const missingRel = await captureNotFound(
      { from: "clinic", id: "clinic1", rel: "no-such-rel" },
      staff,
    );
    const hiddenRel = await captureNotFound(
      { from: "clinic", id: "clinic1", rel: "pay-statements" },
      staff,
    );
    const hiddenPanel = await captureNotFound(
      { from: "clinic", id: "clinic1", rel: "audit-summary" },
      staff,
    );
    const invalidId = await captureNotFound(
      { from: "clinic", id: "bad!id", rel: "bookings" },
      staff,
    );

    // Zero existence or name leakage across every single hidden/missing variant
    expect(hiddenParent.text).not.toContain("Secret Clinic");
    expect(hiddenRel.text).not.toContain("Pay statements");
    expect(hiddenPanel.text).not.toContain("Audit summary");
    expect(hiddenParent.html).toBe(missingParent.html);
    expect(missingRel.html).toBe(missingParent.html);
    expect(hiddenRel.html).toBe(missingParent.html);
    expect(hiddenPanel.html).toBe(missingParent.html);
    expect(invalidId.html).toBe(missingParent.html);
  });

  it("passes identical relationshipCriteria as hub counts plus locked where/fixed/initial/canCreate/via/breadcrumbs/back", async () => {
    const h = makeHarness();
    const clinic = h.records["clinic:clinic1"] as Clinic;

    // Render hub list first to record count criteria
    const listView = render(
      h.wrap(<h.engine.RelationshipList from="clinic" row={clinic} />),
    );
    await wait(30);
    const bookingsCountQuery = h.countQueriesSeen.find(
      (q) =>
        q.ref === "booking" &&
        !(
          "status" in q.criteria &&
          Array.isArray(q.criteria.status) &&
          q.criteria.status.includes("billed")
        ),
    );
    listView.rerender(null);

    // Now render RelationshipPage for the same relationship
    render(
      h.wrap(
        <h.engine.RelationshipPage from="clinic" id="clinic1" rel="bookings" />,
      ),
    );
    await wait(30);

    expect(getTestId("adapter-list").textContent).toBe("Bookings [booking]");
    const passed = h.listCalls.at(-1)!;
    expect(passed.ref_).toBe("booking");
    expect(passed.where).toEqual({ clinicIds: ["clinic1"] });
    expect(passed.criteria).toEqual(bookingsCountQuery!.criteria);
    expect(passed.fixed).toEqual({ clinicId: "clinic1" });
    expect(passed.initial).toEqual({ status: "open" });
    expect(passed.canCreate).toBe(true);
    expect(passed.via).toBe("clinics.clinic1.bookings");
    expect(passed.breadcrumbs.map((c) => c.label)).toEqual([
      "Organizations",
      "North Health",
      "Downtown Clinic",
    ]);

    passed.back.onPress();
    expect(h.router.replace).toHaveBeenCalledExactlyOnceWith(
      "/clinics/clinic1",
    );
  });

  it("supports relationship.View escape hatch and page panels", async () => {
    const h = makeHarness();
    const view = render(
      h.wrap(
        <h.engine.RelationshipPage from="clinic" id="clinic1" rel="calendar" />,
      ),
    );
    await wait(30);
    expect(getTestId("custom-calendar-view").textContent).toBe(
      "Calendar: Schedule calendar (Downtown Clinic)",
    );
    expect(queryTestId("adapter-list")).toBeNull();

    view.rerender(
      h.wrap(
        <h.engine.RelationshipPage
          from="clinic"
          id="clinic1"
          rel="audit-summary"
        />,
      ),
    );
    await wait(30);
    expect(getTestId("audit-panel-body").textContent).toBe(
      "Audit for Downtown Clinic",
    );
    expect(h.panelCalls.at(-1)?.row.id).toBe("clinic1");
  });

  it("handles composite IDs (2027-01-01_clinic1_prof1) end-to-end across RelationshipPage, RecordLink, and useBreadcrumbs", async () => {
    const h = makeHarness();
    render(
      h.wrap(
        <>
          <h.engine.RecordLink
            to="hoursDay"
            id={compositeId}
            via={formatVia(h.adapter.nodes.clinic, "clinic1", "hoursDays")}
            testID="hours-link"
          >
            Jan 1 Hours
          </h.engine.RecordLink>
          <h.engine.RelationshipPage
            from="hoursDay"
            id={compositeId}
            rel="bookings"
          />
        </>,
      ),
    );
    await settleQueries(h.queryClient);

    const hoursLink = getTestId("hours-link");
    expect(hoursLink.tagName).toBe("A");
    expect(hoursLink.getAttribute("href")).toBe(
      `/hours/${compositeId}?via=clinics.clinic1.hours-days`,
    );

    const passed = h.listCalls.at(-1)!;
    expect(passed.parent.id).toBe(compositeId);
    expect(passed.via).toBe(`hours.${compositeId}.bookings`);
    expect(passed.where).toEqual({
      clinicIds: ["clinic1"],
      professionalIds: ["prof1"],
    });
    expect(passed.fixed).toEqual({
      clinicId: "clinic1",
      professionalId: "prof1",
    });
    expect(passed.breadcrumbs.map((c) => c.label)).toEqual([
      "Organizations",
      "North Health",
      "Downtown Clinic",
      "2027-01-01 · clinic1",
    ]);
  });
});

describe("useBreadcrumbs and RecordLink", () => {
  it("walks up to 3 parents and ignores forged or stale via in useBreadcrumbs", async () => {
    const h = makeHarness({
      params: { via: "clinics.does-not-exist.bookings", status: "open" },
    });
    const booking = h.records["booking:b1"] as Booking;

    const results: Array<ReturnType<typeof h.engine.useBreadcrumbs>> = [];
    const Probe = ({ ref_, row }: { ref_: Ref; row: Row }) => {
      results.push(h.engine.useBreadcrumbs(ref_, row));
      return null;
    };

    render(h.wrap(<Probe ref_="booking" row={booking} />));
    await settleQueries(h.queryClient);

    const latest = results.at(-1)!;
    // Forged missing via is ignored; falls back to booking -> hoursDay -> clinic -> org
    expect(latest.crumbs.map((c) => c.label)).toEqual([
      "Organizations",
      "North Health",
      "Downtown Clinic",
      "2027-01-01 · clinic1",
      "Bookings",
    ]);
    expect(latest.parent).toEqual({
      label: "Bookings",
      href: `/hours/${compositeId}/bookings?status=open`,
    });

    // 4-deep note stops at 3 parents (booking, hoursDay, clinic)
    const note = h.records["note:n1"] as Note;
    results.length = 0;
    render(h.wrap(<Probe ref_="note" row={note} />));
    await settleQueries(h.queryClient);
    expect(results.at(-1)!.crumbs.map((c) => c.label)).toEqual([
      "Clinics",
      "Downtown Clinic",
      "2027-01-01 · clinic1",
      "Morning Shift",
      "Notes",
    ]);
  });

  it("renders RecordLink as an HTML link on web and a Pressable button on native", () => {
    const h = makeHarness();
    const view = render(
      h.wrap(
        <h.engine.RecordLink to="clinic" id="clinic1" testID="clinic-link">
          Downtown Clinic
        </h.engine.RecordLink>,
      ),
    );
    const link = getTestId("clinic-link");
    expect(link.tagName).toBe("A");
    expect(link.getAttribute("href")).toBe("/clinics/clinic1");

    // Normal click routes via SPA push
    press(link);
    expect(h.router.push).toHaveBeenCalledExactlyOnceWith("/clinics/clinic1");

    // Middle and modified clicks do not hijack browser behavior
    h.router.push.mockClear();
    for (const init of [{ metaKey: true }, { ctrlKey: true }, { button: 1 }]) {
      const ev = new MouseEvent("click", {
        bubbles: true,
        cancelable: true,
        ...init,
      });
      act(() => {
        link.dispatchEvent(ev);
      });
      expect(ev.defaultPrevented).toBe(false);
    }
    expect(h.router.push).not.toHaveBeenCalled();

    // On native, renders role="button" without href and still calls router.push
    Platform.OS = "ios";
    view.rerender(
      h.wrap(
        <h.engine.RecordLink to="clinic" id="clinic1" testID="clinic-link">
          Downtown Clinic
        </h.engine.RecordLink>,
      ),
    );
    const nativeBtn = getTestId("clinic-link");
    expect(nativeBtn.getAttribute("role")).toBe("button");
    expect(nativeBtn.getAttribute("href")).toBeNull();
    press(nativeBtn);
    expect(h.router.push).toHaveBeenCalledExactlyOnceWith("/clinics/clinic1");
  });
});

describe("record engine edge cases and privacy regressions", () => {
  it("preserves stale record.data and breadcrumbs on failed background refetch", async () => {
    let failClinic = false;
    let failOrg = false;
    const h = makeHarness();
    const recordQuerySpy = vi.fn((ref: Ref, id: string) => ({
      queryKey: ["record", ref, id],
      queryFn: async () => {
        if (ref === "clinic" && id === "clinic1" && failClinic) {
          throw new Error("Network blip on clinic");
        }
        if (ref === "org" && id === "org1" && failOrg) {
          throw new Error("Network blip on org");
        }
        return h.records[`${ref}:${id}`] ?? null;
      },
      retry: false,
    }));

    const engine = createRecordEngine({
      ...h.adapter,
      recordQuery: recordQuerySpy,
    });

    render(
      h.wrap(
        <engine.RelationshipPage from="clinic" id="clinic1" rel="bookings" />,
      ),
    );
    await wait(40);
    expect(getTestId("adapter-list").textContent).toBe("Bookings [booking]");
    expect(h.listCalls.at(-1)!.breadcrumbs.map((c) => c.label)).toEqual([
      "Organizations",
      "North Health",
      "Downtown Clinic",
    ]);

    // Trigger failed background refetches on both parent and ancestor
    failClinic = true;
    failOrg = true;
    await act(async () => {
      await h.queryClient.refetchQueries({ queryKey: ["record"] });
    });
    await wait(20);

    // Mounted list and breadcrumb trail stay intact instead of flashing not-found
    expect(queryTestId("relationship-page-not-found")).toBeNull();
    expect(getTestId("adapter-list").textContent).toBe("Bookings [booking]");
    expect(h.listCalls.at(-1)!.breadcrumbs.map((c) => c.label)).toEqual([
      "Organizations",
      "North Health",
      "Downtown Clinic",
    ]);
  });

  it("resets mounted local state in List, relationship.View, and panel.Component when switching parents or relationships", async () => {
    const clinic1: Clinic = { id: "c1", orgId: "org1", name: "Clinic One" };
    const clinic2: Clinic = { id: "c2", orgId: "org1", name: "Clinic Two" };
    const org1: Org = { id: "org1", name: "North Health" };
    const records: Record<string, Row | null> = {
      "org:org1": org1,
      "clinic:c1": clinic1,
      "clinic:c2": clinic2,
    };

    const StatefulList = (props: ScopedListProps<Row> & { ref_: Ref }) => {
      const [draft, setDraft] = useState("clean");
      return (
        <View testID="stateful-list">
          <Text testID="list-state">{`${props.parent.id}:${props.rel}:${draft}`}</Text>
          <Button testID="dirty-list" onPress={() => setDraft("dirty")}>
            Dirty
          </Button>
        </View>
      );
    };

    const StatefulView = (props: ScopedListProps<Clinic>) => {
      const [draft, setDraft] = useState("clean");
      return (
        <View testID="stateful-view">
          <Text testID="view-state">{`${props.parent.id}:${draft}`}</Text>
          <Button testID="dirty-view" onPress={() => setDraft("dirty")}>
            Dirty
          </Button>
        </View>
      );
    };

    const StatefulPanel = ({ row }: { row: Clinic }) => {
      const [draft, setDraft] = useState("clean");
      return (
        <View testID="stateful-panel">
          <Text testID="panel-state">{`${row.id}:${draft}`}</Text>
          <Button testID="dirty-panel" onPress={() => setDraft("dirty")}>
            Dirty
          </Button>
        </View>
      );
    };

    const h = makeHarness({ records });
    const clinicWithStateful: RecordNode<Clinic, Viewer, Ref> = {
      ...h.adapter.nodes.clinic,
      related: [
        {
          key: "bookings",
          title: "Bookings",
          to: "booking",
          where: (row) => ({ clinicIds: [row.id] }),
        },
        {
          key: "hoursDays",
          title: "Hours days",
          to: "hoursDay",
          where: (row) => ({ clinicId: row.id }),
        },
        {
          key: "calendar",
          title: "Calendar",
          to: "booking",
          where: (row) => ({ clinicIds: [row.id] }),
          View: StatefulView,
        },
      ],
      panels: [
        {
          key: "auditSummary",
          title: "Audit summary",
          placement: "page",
          Component: StatefulPanel,
        },
      ],
    };

    // Pre-populate cache for both c1 and c2 so switches happen synchronously from cache
    h.queryClient.setQueryData(["record", "clinic", "c1"], clinic1);
    h.queryClient.setQueryData(["record", "clinic", "c2"], clinic2);

    const engine = createRecordEngine({
      ...h.adapter,
      nodes: { ...h.adapter.nodes, clinic: clinicWithStateful },
      List: StatefulList,
    });

    // 1. List resets when switching c1 -> c2 and when switching bookings -> hours-days
    const view = render(
      h.wrap(<engine.RelationshipPage from="clinic" id="c1" rel="bookings" />),
    );
    await wait(20);
    expect(getTestId("list-state").textContent).toBe("c1:bookings:clean");
    press(getTestId("dirty-list"));
    expect(getTestId("list-state").textContent).toBe("c1:bookings:dirty");

    view.rerender(
      h.wrap(<engine.RelationshipPage from="clinic" id="c2" rel="bookings" />),
    );
    await wait(20);
    expect(getTestId("list-state").textContent).toBe("c2:bookings:clean");

    press(getTestId("dirty-list"));
    expect(getTestId("list-state").textContent).toBe("c2:bookings:dirty");
    view.rerender(
      h.wrap(
        <engine.RelationshipPage from="clinic" id="c2" rel="hours-days" />,
      ),
    );
    await wait(20);
    expect(getTestId("list-state").textContent).toBe("c2:hours-days:clean");

    // 2. relationship.View resets when switching c1 -> c2
    view.rerender(
      h.wrap(<engine.RelationshipPage from="clinic" id="c1" rel="calendar" />),
    );
    await wait(20);
    press(getTestId("dirty-view"));
    expect(getTestId("view-state").textContent).toBe("c1:dirty");
    view.rerender(
      h.wrap(<engine.RelationshipPage from="clinic" id="c2" rel="calendar" />),
    );
    await wait(20);
    expect(getTestId("view-state").textContent).toBe("c2:clean");

    // 3. panel.Component resets when switching c1 -> c2
    view.rerender(
      h.wrap(
        <engine.RelationshipPage from="clinic" id="c1" rel="audit-summary" />,
      ),
    );
    await wait(20);
    press(getTestId("dirty-panel"));
    expect(getTestId("panel-state").textContent).toBe("c1:dirty");
    view.rerender(
      h.wrap(
        <engine.RelationshipPage from="clinic" id="c2" rel="audit-summary" />,
      ),
    );
    await wait(20);
    expect(getTestId("panel-state").textContent).toBe("c2:clean");
  });

  it("threads lookup into 3-argument relationship/panel predicates and panel.Component", async () => {
    const h = makeHarness({ viewer: { id: "u-staff", isAdmin: false } });
    const orgRow: Org = { id: "org1", name: "Standing Org" };
    const lookupFn: Lookup<Ref> = (ref, id) =>
      ref === "org" && id === "org1" ? orgRow : undefined;

    const LookupPanel = ({
      row,
      lookup,
    }: {
      row: Clinic;
      viewer: Viewer | undefined;
      lookup: Lookup<Ref>;
    }) => (
      <View testID="lookup-panel">
        <Text>{`Org: ${(lookup("org", row.orgId) as Org | undefined)?.name}`}</Text>
      </View>
    );

    const clinicWithLookup: RecordNode<Clinic, Viewer, Ref> = {
      ...h.adapter.nodes.clinic,
      related: [
        {
          key: "standingBookings",
          title: "Standing bookings",
          to: "booking",
          where: (row) => ({ clinicIds: [row.id] }),
          // 3-arg predicate using lookup
          visible: (row, _viewer, lookup) =>
            (lookup("org", row.orgId) as Org | undefined)?.name ===
            "Standing Org",
          canCreate: (row, _viewer, lookup) =>
            Boolean(lookup("org", row.orgId)),
        },
        {
          key: "twoArgRule",
          title: "Two arg rule",
          to: "booking",
          where: (row) => ({ clinicIds: [row.id] }),
          // 2-arg predicate stays unchanged
          visible: (_row, viewer) => Boolean(viewer),
        },
      ],
      panels: [
        {
          key: "standingPanel",
          title: "Standing panel",
          placement: "page",
          visible: (row, _viewer, lookup) => Boolean(lookup("org", row.orgId)),
          Component: LookupPanel,
        },
      ],
    };

    const engine = createRecordEngine({
      ...h.adapter,
      nodes: { ...h.adapter.nodes, clinic: clinicWithLookup },
      useLookup: () => ({ lookup: lookupFn, pending: false }),
    });

    const clinic = h.records["clinic:clinic1"] as Clinic;
    const view = render(
      h.wrap(<engine.RelationshipList from="clinic" row={clinic} />),
    );
    await wait(20);
    expect(getRole("link", "Standing bookings, 42")).toBeDefined();
    expect(getRole("link", "Two arg rule, 42")).toBeDefined();
    expect(getRole("link", "Standing panel")).toBeDefined();

    view.rerender(
      h.wrap(
        <engine.RelationshipPage
          from="clinic"
          id="clinic1"
          rel="standing-bookings"
        />,
      ),
    );
    await wait(20);
    expect(h.listCalls.at(-1)?.canCreate).toBe(true);

    view.rerender(
      h.wrap(
        <engine.RelationshipPage
          from="clinic"
          id="clinic1"
          rel="standing-panel"
        />,
      ),
    );
    await wait(20);
    expect(getTestId("lookup-panel").textContent).toBe("Org: Standing Org");
  });

  it("never passes hidden parents to adapter.useLookup on RelationshipPage or RelationshipList", async () => {
    const h = makeHarness({ viewer: { id: "u-staff", isAdmin: false } });
    const useLookupSpy = vi.fn((_rows: readonly Row[]) => ({
      lookup: () => undefined,
      pending: false,
    }));

    const engine = createRecordEngine({
      ...h.adapter,
      useLookup: useLookupSpy,
    });

    const view = render(
      h.wrap(
        <engine.RelationshipPage from="clinic" id="secret" rel="bookings" />,
      ),
    );
    await wait(30);
    expect(getTestId("relationship-page-not-found")).toBeDefined();
    for (const [rowsArg] of useLookupSpy.mock.calls) {
      expect(rowsArg).toEqual([]);
    }

    useLookupSpy.mockClear();
    const secretClinic = h.records["clinic:secret"] as Clinic;
    view.rerender(
      h.wrap(<engine.RelationshipList from="clinic" row={secretClinic} />),
    );
    await wait(20);
    for (const [rowsArg] of useLookupSpy.mock.calls) {
      expect(rowsArg).toEqual([]);
    }
  });

  it("kills all 5 privacy/navigation mutations: hidden via, hidden parent, invalid id query skip, trimTrail, canGoBack", async () => {
    const staff: Viewer = { id: "u-staff", isAdmin: false };
    const secretClinic = {
      id: "secret",
      orgId: "org1",
      name: "Secret Clinic",
      restricted: true,
    } satisfies Clinic;
    const bookingInSecret: Booking = {
      id: "b-secret",
      clinicId: "secret",
      professionalId: "prof1",
      status: "open",
      title: "Public Shift",
    };

    // 1. node.visible hiding a parent named in `via` is ignored and never sent to useLookup
    const hVia = makeHarness({
      viewer: staff,
      params: { via: "clinics.secret.bookings" },
      records: {
        "clinic:secret": secretClinic,
        "booking:b-secret": bookingInSecret,
      },
    });
    const useLookupVia = vi.fn((_rows: readonly Row[]) => ({
      lookup: () => undefined,
      pending: false,
    }));
    const viaEngine = createRecordEngine({
      ...hVia.adapter,
      useLookup: useLookupVia,
    });
    const viaCrumbs: Array<ReturnType<typeof viaEngine.useBreadcrumbs>> = [];
    const ViaProbe = ({ row }: { row: Row }) => {
      viaCrumbs.push(viaEngine.useBreadcrumbs("booking", row));
      return null;
    };
    const v1 = render(hVia.wrap(<ViaProbe row={bookingInSecret} />));
    await wait(40);
    // Neither `via` nor `parent` leaks "Secret Clinic" (also proves mutation #2: parentNode.visible)
    expect(viaCrumbs.at(-1)!.crumbs.map((c) => c.label)).toEqual(["Bookings"]);
    expect(
      viaCrumbs.at(-1)!.crumbs.some((c) => c.label.includes("Secret Clinic")),
    ).toBe(false);
    // Hidden via parent must never be passed to useLookup
    for (const [rowsArg] of useLookupVia.mock.calls) {
      expect(rowsArg.some((r) => r.id === "secret")).toBe(false);
    }
    v1.rerender(null);

    // 2. parentNode.visible keeps hidden parent names out of breadcrumbs even without `via`
    const hParent = makeHarness({
      viewer: staff,
      records: {
        "clinic:secret": secretClinic,
        "booking:b-secret": bookingInSecret,
      },
    });
    const parentCrumbs: Array<
      ReturnType<typeof hParent.engine.useBreadcrumbs>
    > = [];
    const ParentProbe = ({ row }: { row: Row }) => {
      parentCrumbs.push(hParent.engine.useBreadcrumbs("booking", row));
      return null;
    };
    const v2 = render(hParent.wrap(<ParentProbe row={bookingInSecret} />));
    await wait(40);
    expect(parentCrumbs.at(-1)!.crumbs.map((c) => c.label)).toEqual([
      "Bookings",
    ]);
    v2.rerender(null);

    // 3. isValidId prevents recordQuery from firing on RelationshipPage
    const hInvalid = makeHarness();
    const recordQuerySpy = vi.fn(hInvalid.adapter.recordQuery);
    const invalidEngine = createRecordEngine({
      ...hInvalid.adapter,
      recordQuery: recordQuerySpy,
    });
    const v3 = render(
      hInvalid.wrap(
        <invalidEngine.RelationshipPage
          from="clinic"
          id="bad!id"
          rel="bookings"
        />,
      ),
    );
    await wait(20);
    expect(getTestId("relationship-page-not-found")).toBeDefined();
    expect(recordQuerySpy).not.toHaveBeenCalled();
    v3.rerender(null);

    // 4. trimTrail hook is called by the engine and trims leading crumbs
    const hTrim = makeHarness();
    const trimTrail = vi.fn((crumbs: Crumb[]) =>
      crumbs[0]?.href === "/orgs" ? crumbs.slice(1) : crumbs,
    );
    const trimEngine = createRecordEngine({
      ...hTrim.adapter,
      trimTrail,
    });
    const trimmedResults: Array<ReturnType<typeof trimEngine.useBreadcrumbs>> =
      [];
    const TrimProbe = () => {
      trimmedResults.push(
        trimEngine.useBreadcrumbs("clinic", hTrim.records["clinic:clinic1"]!),
      );
      return null;
    };
    const v4 = render(hTrim.wrap(<TrimProbe />));
    await wait(30);
    expect(trimTrail).toHaveBeenCalled();
    expect(trimmedResults.at(-1)!.crumbs.map((c) => c.label)).toEqual([
      "North Health",
      "Clinics",
    ]);
    v4.rerender(null);

    // 5. canGoBack() true calls router.back(), false calls router.replace(parent.href)
    const hBackTrue = makeHarness({ canGoBack: true });
    const v5 = render(
      hBackTrue.wrap(
        <hBackTrue.engine.RelationshipPage
          from="clinic"
          id="clinic1"
          rel="bookings"
        />,
      ),
    );
    await wait(30);
    hBackTrue.listCalls.at(-1)!.back.onPress();
    expect(hBackTrue.router.back).toHaveBeenCalledOnce();
    expect(hBackTrue.router.replace).not.toHaveBeenCalled();
    v5.rerender(null);

    const hBackFalse = makeHarness({ canGoBack: false });
    render(
      hBackFalse.wrap(
        <hBackFalse.engine.RelationshipPage
          from="clinic"
          id="clinic1"
          rel="bookings"
        />,
      ),
    );
    await wait(30);
    hBackFalse.listCalls.at(-1)!.back.onPress();
    expect(hBackFalse.router.back).not.toHaveBeenCalled();
    expect(hBackFalse.router.replace).toHaveBeenCalledExactlyOnceWith(
      "/clinics/clinic1",
    );
  });

  it("respects function-style enabled on recordQuery, strips custom scopedParamKeys, avoids leaking child query on not-found, uses router.navigateUp, deduplicates counts, and keeps stale counts on refresh failure", async () => {
    // Function-style enabled: () => false is preserved when ID is valid
    const hEnabled = makeHarness();
    const queryFnSpy = vi.fn(
      async () => hEnabled.records["clinic:clinic1"] ?? null,
    );
    const enabledEngine = createRecordEngine({
      ...hEnabled.adapter,
      recordQuery: (ref, id) => ({
        queryKey: ["record", ref, id],
        queryFn: queryFnSpy,
        enabled: () => false,
      }),
    });
    const v1 = render(
      hEnabled.wrap(
        <enabledEngine.RelationshipPage
          from="clinic"
          id="clinic1"
          rel="bookings"
        />,
      ),
    );
    await wait(20);
    expect(queryFnSpy).not.toHaveBeenCalled();
    expect(getTestId("relationship-page-loading")).toBeDefined();
    v1.rerender(null);

    // Custom scopedParamKeys, no child filter leak on not-found RelationshipPage, router.navigateUp
    const navigateUp = vi.fn();
    const hNav = makeHarness({
      params: {
        section: "clinics",
        recordId: "clinic1",
        status: "open",
      },
    });
    const navEngine = createRecordEngine({
      ...hNav.adapter,
      scopedParamKeys: ["section", "recordId"],
      router: { ...hNav.router, navigateUp },
    });

    // On detail page (`includeSelf: false`), `section`/`recordId` are stripped while `status=open` is kept
    const detailCrumbs: Array<ReturnType<typeof navEngine.useBreadcrumbs>> = [];
    const DetailProbe = () => {
      detailCrumbs.push(
        navEngine.useBreadcrumbs("clinic", hNav.records["clinic:clinic1"]!),
      );
      return null;
    };
    const v2 = render(hNav.wrap(<DetailProbe />));
    await wait(30);
    expect(detailCrumbs.at(-1)!.parent.href).toBe(
      "/orgs/org1/clinics?status=open",
    );
    detailCrumbs.at(-1)!.crumbs[0]!.onPress?.();
    expect(navigateUp).toHaveBeenCalledExactlyOnceWith("/orgs");
    expect(hNav.router.push).not.toHaveBeenCalled();
    v2.rerender(null);

    // On not-found RelationshipPage (`includeSelf: true`), child filter `?status=open` must NOT leak onto `/clinics`
    const v3 = render(
      hNav.wrap(
        <navEngine.RelationshipPage
          from="clinic"
          id="missing-id"
          rel="bookings"
        />,
      ),
    );
    await wait(30);
    const clinicsCrumb = getRole("link", "Clinics");
    expect(clinicsCrumb.getAttribute("href")).toBe("/clinics");
    v3.rerender(null);

    // Deduplicated identical count queries + stale count kept on failed background refresh
    let failCountRefresh = false;
    const countFnSpy = vi.fn(async () => {
      if (failCountRefresh) throw new Error("Temporary outage");
      return 19;
    });
    const hCounts = makeHarness();
    const dupNode: RecordNode<Clinic, Viewer, Ref> = {
      ...hCounts.adapter.nodes.clinic,
      related: [
        {
          key: "bookingsA",
          title: "Bookings A",
          to: "booking",
          where: (row) => ({ clinicIds: [row.id] }),
        },
        {
          key: "bookingsB",
          title: "Bookings B",
          to: "booking",
          where: (row) => ({ clinicIds: [row.id] }),
        },
      ],
      panels: [],
    };
    const countEngine = createRecordEngine({
      ...hCounts.adapter,
      nodes: { ...hCounts.adapter.nodes, clinic: dupNode },
      countQuery: (ref, criteria) => ({
        queryKey: ["shared-count", ref, criteria],
        queryFn: countFnSpy,
        retry: false,
      }),
    });

    const clinic = hCounts.records["clinic:clinic1"] as Clinic;
    render(
      hCounts.wrap(<countEngine.RelationshipList from="clinic" row={clinic} />),
    );
    await wait(30);

    // Deduplicated to a single fetch, both rows display 19
    expect(countFnSpy).toHaveBeenCalledTimes(1);
    expect(getRole("link", "Bookings A, 19")).toBeDefined();
    expect(getRole("link", "Bookings B, 19")).toBeDefined();

    // Background refresh fails -> cached stale count (19) stays visible
    failCountRefresh = true;
    await act(async () => {
      await hCounts.queryClient.refetchQueries({ queryKey: ["shared-count"] });
    });
    await wait(20);
    expect(getRole("link", "Bookings A, 19")).toBeDefined();
    expect(getRole("link", "Bookings B, 19")).toBeDefined();
  });

  it("supports typed custom lookup generic L with zero per-rule manual annotations and preserves attached helpers in via breadcrumbs", async () => {
    type AppLookup = Lookup<Ref> & {
      hasGroup: (clinicId: string, groupId: string) => boolean;
    };

    const h = makeHarness({
      viewer: { id: "u-staff", isAdmin: false },
      params: { via: "clinics.clinic1.group-bookings" },
    });

    const appLookup: AppLookup = Object.assign(
      ((ref: Ref, id: string) =>
        h.records[`${ref}:${id}`] ?? undefined) as Lookup<Ref>,
      {
        hasGroup: (clinicId: string, groupId: string) =>
          clinicId === "clinic1" && groupId === "ops-team",
      },
    );

    const typedClinicNode: RecordNode<Clinic, Viewer, Ref, AppLookup> = {
      ref: "clinic",
      title: "Clinics",
      path: "/clinics",
      heading: (row) => row.name,
      parent: (row) => ({ ref: "org", id: row.orgId, rel: "clinics" }),
      related: [
        {
          key: "groupBookings",
          title: "Group bookings",
          to: "booking",
          where: (row) => ({ clinicIds: [row.id] }),
          // Zero manual annotations on visible and canCreate: `lookup` is inferred as AppLookup
          visible: (row, _viewer, lookup) =>
            lookup.hasGroup(row.id, "ops-team"),
          canCreate: (row, _viewer, lookup) =>
            lookup.hasGroup(row.id, "ops-team"),
        },
      ],
      panels: [
        {
          key: "groupPanel",
          title: "Group panel",
          placement: "page",
          visible: (row, _viewer, lookup) =>
            lookup.hasGroup(row.id, "ops-team"),
          Component: ({ row, lookup }) => (
            <View testID="typed-lookup-panel">
              <Text>{String(lookup.hasGroup(row.id, "ops-team"))}</Text>
            </View>
          ),
        },
      ],
    };

    const typedAdapter: RecordAdapter<Viewer, Ref, AppLookup> = {
      ...h.adapter,
      nodes: {
        ...h.adapter.nodes,
        clinic: typedClinicNode,
      },
      useLookup: () => ({ lookup: appLookup, pending: false }),
    };

    const engine = createRecordEngine(typedAdapter);
    const booking = h.records["booking:b1"] as Booking;

    const results: Array<ReturnType<typeof engine.useBreadcrumbs>> = [];
    const Probe = () => {
      results.push(engine.useBreadcrumbs("booking", booking));
      return null;
    };
    const view = render(h.wrap(<Probe />));
    await wait(40);

    // Attached lookup helper survives into `via` scope resolution during useBreadcrumbs
    expect(results.at(-1)!.crumbs.at(-1)).toMatchObject({
      label: "Group bookings",
      href: "/clinics/clinic1/group-bookings",
    });

    // Typed panel receives AppLookup without manual casting
    view.rerender(
      h.wrap(
        <engine.RelationshipPage
          from="clinic"
          id="clinic1"
          rel="group-panel"
        />,
      ),
    );
    await wait(30);
    expect(getTestId("typed-lookup-panel").textContent).toBe("true");
  });

  it("falls back to visible own parent when via names a hidden parent, guards useLookup for hidden rows in hooks, and deduplicates count keys regardless of object property order", async () => {
    const staff: Viewer = { id: "u-staff", isAdmin: false };
    const secretClinic: Clinic = {
      id: "secret",
      orgId: "org1",
      name: "Secret Clinic",
      restricted: true,
    };
    // Booking has a visible own parent (hoursDay) AND matches the hidden via parent's where (`clinicIds: ["secret"]`)
    const bookingWithVisibleOwnParent: Booking = {
      id: "b-cross",
      clinicId: "secret",
      professionalId: "prof1",
      hoursDayId: compositeId,
      status: "open",
      title: "Cross-clinic shift",
    };

    // 1. Hidden `via` parent must fall back to the visible own parent (`hoursDay`), never leaking Secret Clinic
    const hCross = makeHarness({
      viewer: staff,
      params: { via: "clinics.secret.bookings" },
      records: {
        "clinic:secret": secretClinic,
        "booking:b-cross": bookingWithVisibleOwnParent,
      },
    });
    const crossResults: Array<ReturnType<typeof hCross.engine.useBreadcrumbs>> =
      [];
    const CrossProbe = () => {
      crossResults.push(
        hCross.engine.useBreadcrumbs("booking", bookingWithVisibleOwnParent),
      );
      return null;
    };
    const v1 = render(hCross.wrap(<CrossProbe />));
    await settleQueries(hCross.queryClient);
    expect(crossResults.at(-1)!.crumbs.map((c) => c.label)).toEqual([
      "Organizations",
      "North Health",
      "Downtown Clinic",
      "2027-01-01 · clinic1",
      "Bookings",
    ]);
    v1.rerender(null);

    // 2. useRelationshipCounts with a hidden row passes [] to adapter.useLookup and fires no count queries
    const hHiddenCounts = makeHarness({ viewer: staff });
    const countLookupSpy = vi.fn((_rows: readonly Row[]) => ({
      lookup: () => undefined,
      pending: false,
    }));
    const countQuerySpy = vi.fn(hHiddenCounts.adapter.countQuery);
    const hiddenCountsEngine = createRecordEngine({
      ...hHiddenCounts.adapter,
      useLookup: countLookupSpy,
      countQuery: countQuerySpy,
    });
    let observedCounts: ReadonlyMap<string, number> = new Map();
    const CountsProbe = () => {
      observedCounts = hiddenCountsEngine.useRelationshipCounts(
        "clinic",
        secretClinic,
      );
      return null;
    };
    const v2 = render(hHiddenCounts.wrap(<CountsProbe />));
    await wait(20);
    expect(observedCounts.size).toBe(0);
    expect(countQuerySpy).not.toHaveBeenCalled();
    for (const [rowsArg] of countLookupSpy.mock.calls) {
      expect(rowsArg).toEqual([]);
    }
    v2.rerender(null);

    // 3. useBreadcrumbs with a hidden row passes [] to adapter.useLookup
    const hHiddenCrumbs = makeHarness({ viewer: staff });
    const crumbsLookupSpy = vi.fn((_rows: readonly Row[]) => ({
      lookup: () => undefined,
      pending: false,
    }));
    const hiddenCrumbsEngine = createRecordEngine({
      ...hHiddenCrumbs.adapter,
      useLookup: crumbsLookupSpy,
    });
    const HiddenCrumbsProbe = () => {
      hiddenCrumbsEngine.useBreadcrumbs("clinic", secretClinic);
      return null;
    };
    const v3 = render(hHiddenCrumbs.wrap(<HiddenCrumbsProbe />));
    await wait(20);
    for (const [rowsArg] of crumbsLookupSpy.mock.calls) {
      expect(rowsArg).toEqual([]);
    }
    v3.rerender(null);

    // 4. Order-independent count query deduplication via hashKey (reversed object key order)
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    const countFn = vi.fn(async () => 7);
    const hKeyOrder = makeHarness();
    const keyOrderNode: RecordNode<Clinic, Viewer, Ref> = {
      ...hKeyOrder.adapter.nodes.clinic,
      related: [
        {
          key: "firstOrder",
          title: "First order",
          to: "booking",
          where: (row) => ({ clinicIds: [row.id], priority: "high" }),
        },
        {
          key: "reversedOrder",
          title: "Reversed order",
          to: "booking",
          where: (row) => ({ priority: "high", clinicIds: [row.id] }),
        },
      ],
      panels: [],
    };
    const keyOrderEngine = createRecordEngine({
      ...hKeyOrder.adapter,
      nodes: { ...hKeyOrder.adapter.nodes, clinic: keyOrderNode },
      countQuery: (ref, criteria) => ({
        queryKey: ["order-count", ref, criteria],
        queryFn: countFn,
        retry: false,
      }),
    });
    const clinic = hKeyOrder.records["clinic:clinic1"] as Clinic;
    render(
      hKeyOrder.wrap(
        <keyOrderEngine.RelationshipList from="clinic" row={clinic} />,
      ),
    );
    await wait(30);
    expect(countFn).toHaveBeenCalledTimes(1);
    expect(getRole("link", "First order, 7")).toBeDefined();
    expect(getRole("link", "Reversed order, 7")).toBeDefined();
    const loggedMessages = [
      ...warnSpy.mock.calls.flat(),
      ...errorSpy.mock.calls.flat(),
    ].map(String);
    expect(
      loggedMessages.some((msg) => msg.includes("Duplicate Queries")),
    ).toBe(false);
    warnSpy.mockRestore();
    errorSpy.mockRestore();
  });

  it("accepts React.FC and React.ComponentType for View, List, and panel.Component with both default and custom lookup L", async () => {
    type CustomLookup = Lookup<Ref> & {
      labelOf: (id: string) => string;
    };

    const h = makeHarness();
    const customLookup: CustomLookup = Object.assign(
      ((ref: Ref, id: string) =>
        h.records[`${ref}:${id}`] ?? undefined) as Lookup<Ref>,
      { labelOf: (id: string) => `tag:${id}` },
    );

    const FcList: FC<ScopedListProps<Row> & { ref_: Ref }> = ({
      title,
      ref_,
    }) => <Text testID="fc-list">{`${title}:${ref_}`}</Text>;

    const FcView: FC<ScopedListProps<Clinic>> = ({ parent }) => (
      <Text testID="fc-view">{`view:${parent.name}`}</Text>
    );

    const FcDefaultPanel: FC<{
      row: Clinic;
      viewer: Viewer | undefined;
      lookup: Lookup<Ref>;
    }> = ({ row }) => <Text testID="fc-default-panel">{`def:${row.id}`}</Text>;

    const CtCustomPanel: ComponentType<{
      row: Clinic;
      viewer: Viewer | undefined;
      lookup: CustomLookup;
    }> = ({ row, lookup }) => (
      <Text testID="ct-custom-panel">{lookup.labelOf(row.id)}</Text>
    );

    // Default lookup adapter with FC List, View, and panel.Component
    const defaultClinicNode: RecordNode<Clinic, Viewer, Ref> = {
      ...h.adapter.nodes.clinic,
      related: [
        {
          key: "bookings",
          title: "Bookings",
          to: "booking",
          where: (row) => ({ clinicIds: [row.id] }),
        },
        {
          key: "calendar",
          title: "Calendar",
          to: "booking",
          where: (row) => ({ clinicIds: [row.id] }),
          View: FcView,
        },
      ],
      panels: [
        {
          key: "summary",
          title: "Summary",
          placement: "page",
          Component: FcDefaultPanel,
        },
      ],
    };

    const defaultEngine = createRecordEngine({
      ...h.adapter,
      nodes: { ...h.adapter.nodes, clinic: defaultClinicNode },
      List: FcList,
    });

    const view = render(
      h.wrap(
        <defaultEngine.RelationshipPage
          from="clinic"
          id="clinic1"
          rel="bookings"
        />,
      ),
    );
    await wait(25);
    expect(getTestId("fc-list").textContent).toBe("Bookings:booking");

    view.rerender(
      h.wrap(
        <defaultEngine.RelationshipPage
          from="clinic"
          id="clinic1"
          rel="calendar"
        />,
      ),
    );
    await wait(25);
    expect(getTestId("fc-view").textContent).toBe("view:Downtown Clinic");

    view.rerender(
      h.wrap(
        <defaultEngine.RelationshipPage
          from="clinic"
          id="clinic1"
          rel="summary"
        />,
      ),
    );
    await wait(25);
    expect(getTestId("fc-default-panel").textContent).toBe("def:clinic1");

    // Custom lookup L adapter with ComponentType panel + FC List + FC View
    const customClinicNode: RecordNode<Clinic, Viewer, Ref, CustomLookup> = {
      ...h.adapter.nodes.clinic,
      related: [
        {
          key: "calendar",
          title: "Calendar",
          to: "booking",
          where: (row) => ({ clinicIds: [row.id] }),
          View: FcView,
        },
      ],
      panels: [
        {
          key: "tagged",
          title: "Tagged",
          placement: "page",
          Component: CtCustomPanel,
        },
      ],
    };

    const customAdapter: RecordAdapter<Viewer, Ref, CustomLookup> = {
      ...h.adapter,
      nodes: { ...h.adapter.nodes, clinic: customClinicNode },
      useLookup: () => ({ lookup: customLookup, pending: false }),
      List: FcList,
    };
    const customEngine = createRecordEngine(customAdapter);

    view.rerender(
      h.wrap(
        <customEngine.RelationshipPage
          from="clinic"
          id="clinic1"
          rel="tagged"
        />,
      ),
    );
    await wait(25);
    expect(getTestId("ct-custom-panel").textContent).toBe("tag:clinic1");
  });
});
