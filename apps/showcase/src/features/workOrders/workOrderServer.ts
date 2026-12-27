import type { ServerTablePage, ServerTableRequest } from "@phouse/app-kit";
import {
  addDays,
  decodeDateRange,
  isInDateRange,
} from "@phouse/ui/utils/dateOnly";
import { pause } from "../../lib/pause";
import { sites, today } from "../jobs/job";
import { crewPeople, getPersonName } from "../people/people";
import {
  workOrderStatus,
  type WorkOrder,
  type WorkOrderStatus,
} from "./workOrder";

/** Task, crew, hours, days from today and status. All of it is made up. */
const rows: readonly (readonly [
  string,
  string,
  number,
  number,
  WorkOrderStatus,
])[] = [
  ["Replace rooftop fan belt", "Mechanical A", 3.5, -4, "active"],
  ["Trace panel 4B circuits", "Electrical B", 6, -2, "waiting"],
  ["Reset loading dock leveler", "Facilities", 1.25, 0, "active"],
  ["Patch stairwell drywall", "Finishes", 4, 2, "scheduled"],
  ["Flush domestic hot water", "Plumbing", 2.75, 3, "scheduled"],
  ["Calibrate gas detectors", "Mechanical A", 5, 4, "scheduled"],
  ["Rehang fire door, level 1", "Facilities", 2, -3, "done"],
  ["Swap corridor lamps", "Electrical B", 12.5, 7, "scheduled"],
  ["Service chilled water pump 2", "Mechanical A", 7.25, 1, "active"],
  ["Reseal lobby skylight", "Finishes", 9, 9, "scheduled"],
  ["Test standby generator", "Electrical B", 3, -5, "waiting"],
  ["Clear storm drain, north lot", "Plumbing", 2.5, -6, "done"],
  ["Balance supply air, floor 3", "Mechanical A", 8, 5, "scheduled"],
  ["Replace card reader, east door", "Electrical B", 1.5, 0, "active"],
  ["Regrout shower room tile", "Finishes", 6.5, 11, "scheduled"],
  ["Inspect lift pit pump", "Facilities", 1.75, -8, "done"],
  ["Rebuild flush valve, level 2", "Plumbing", 1, 1, "scheduled"],
  ["Repair overhead door track", "Facilities", 4.5, -1, "active"],
  ["Fit new thermostats, west wing", "Electrical B", 5.5, 6, "scheduled"],
  ["Descale boiler heat exchanger", "Mechanical A", 10, 12, "scheduled"],
  ["Repaint parking bay lines", "Finishes", 14, 16, "scheduled"],
  ["Replace backflow preventer", "Plumbing", 3.25, 8, "waiting"],
  ["Tighten switchgear lugs", "Electrical B", 2.25, -7, "done"],
  ["Lubricate cooling tower fans", "Mechanical A", 1.5, 10, "scheduled"],
  ["Level server room floor tiles", "Facilities", 3.75, 4, "scheduled"],
  ["Repair cracked window, room 204", "Finishes", 2, -9, "done"],
  ["Insulate condensate line", "Plumbing", 2.5, 13, "scheduled"],
  ["Program after-hours lighting", "Electrical B", 4, 14, "scheduled"],
  ["Replace air handler filters", "Mechanical A", 3, -10, "done"],
  ["Anchor storage racking", "Facilities", 6, 18, "scheduled"],
  ["Touch up exam room paint", "Finishes", 5, 20, "scheduled"],
  ["Unblock roof drains", "Plumbing", 1.5, -1, "waiting"],
];

const pick = <Item>(items: readonly Item[], index: number): Item => {
  const item = items[index % items.length];
  if (item === undefined) throw new Error("Pick from a list with items.");
  return item;
};

const createWorkOrders = (): WorkOrder[] =>
  rows.map(([task, crew, hours, day, status], index) => ({
    id: `WO-${1482 - index}`,
    task,
    crew,
    hours,
    status,
    site: pick(sites, index * 3 + Math.floor(index / 10)),
    leadId: pick(crewPeople, index * 5).value,
    due: addDays(today, day),
    estimate: Math.round(hours * 118 + ((index * 73) % 9) * 45),
    notes:
      status === "waiting"
        ? "Waiting for a part. The supplier calls when it ships."
        : "Sign in at the front desk before you start.",
  }));

const sortValue = (order: WorkOrder, key: string): string | number => {
  switch (key) {
    case "task":
      return order.task;
    case "site":
      return order.site;
    case "lead":
      return getPersonName(order.leadId);
    case "crew":
      return order.crew;
    case "status":
      return workOrderStatus[order.status].label;
    case "hours":
      return order.hours;
    case "estimate":
      return order.estimate;
    case "id":
      return order.id;
    default:
      return order.due;
  }
};

const compare = (a: string | number, b: string | number): number =>
  typeof a === "number" && typeof b === "number"
    ? a - b
    : String(a).localeCompare(String(b));

/** A made-up server in memory. It searches, filters, sorts and pages. */
export const createWorkOrderServer = ({ latency = 350 } = {}) => {
  let orders = createWorkOrders();
  return {
    list: async ({
      search,
      sort,
      filters,
      page,
      pageSize,
      signal,
    }: ServerTableRequest): Promise<ServerTablePage<WorkOrder>> => {
      await pause(latency, signal);
      const words = search.toLowerCase().split(/\s+/).filter(Boolean);
      const range = decodeDateRange(filters.due?.[0]);
      const matches = orders
        .filter((order) => {
          const text = [
            order.id,
            order.task,
            order.site,
            order.crew,
            getPersonName(order.leadId),
          ]
            .join(" ")
            .toLowerCase();
          return (
            words.every((word) => text.includes(word)) &&
            (filters.status?.includes(order.status) ?? true) &&
            (filters.site?.includes(order.site) ?? true) &&
            (filters.lead?.includes(order.leadId) ?? true) &&
            isInDateRange(order.due, range)
          );
        })
        .sort((a, b) => {
          const key = sort?.key ?? "due";
          const order = compare(sortValue(a, key), sortValue(b, key));
          return (
            (sort?.direction === "desc" ? -order : order) ||
            a.id.localeCompare(b.id)
          );
        });
      const end = page * pageSize;
      return {
        rows: matches.slice(end - pageSize, end),
        hasMore: end < matches.length,
        totalCount: matches.length,
      };
    },

    setStatus: async (ids: readonly string[], status: WorkOrderStatus) => {
      await pause(latency);
      orders = orders.map((order) =>
        ids.includes(order.id) ? { ...order, status } : order,
      );
    },
  };
};

export const workOrderServer = createWorkOrderServer();
