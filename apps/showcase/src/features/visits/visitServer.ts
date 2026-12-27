import type {
  AsyncComboboxRequest,
  ServerTablePage,
  ServerTableRequest,
} from "@phouse/app-kit";
import type { SelectOption } from "@phouse/ui";
import {
  addDays,
  decodeDateRange,
  isInDateRange,
} from "@phouse/ui/utils/dateOnly";
import { pause } from "../../lib/pause";
import { sites } from "../jobs/job";
import { crewPeople, findPeople } from "../people/people";
import {
  today,
  VisitStatusSchema,
  visitStatus,
  type Visit,
  type VisitStatus,
  type VisitTime,
} from "./visit";

/*
 * A made-up server that lives in memory. The same clicks always give the same
 * answers. It filters, sorts and pages, so the page never sees the full list.
 */

const purposes = [
  "Lift inspection",
  "Boiler service",
  "Roof leak survey",
  "Fire panel test",
  "Loading dock repair",
  "Air handler filters",
  "Emergency lighting check",
];
const times = ["08:00", "09:30", "11:15", "13:00", "14:45", "16:30"];

const pick = <Item>(items: readonly Item[], index: number): Item => {
  const item = items[index % items.length];
  if (item === undefined) throw new Error("Pick from a list with items.");
  return item;
};

const createVisits = (): Visit[] =>
  Array.from({ length: 46 }, (_, index) => {
    // Jumps through the calendar, so the list does not start out sorted.
    const day = ((index * 17) % 46) - 12;
    const isPast = day < 0;
    return {
      id: `V-${1201 + index}`,
      purpose: pick(purposes, index * 3),
      site: pick(sites, index * 5 + Math.floor(index / 4)),
      status: isPast
        ? pick(["completed", "completed", "cancelled"] as const, index)
        : pick(["requested", "confirmed", "confirmed"] as const, index),
      date: addDays(today, day),
      time: pick(times, index),
      leadId: pick(crewPeople, index * 7).value,
      followUp: index % 5 === 0 ? addDays(today, day + 14) : null,
    };
  });

const sortValue = (visit: Visit, key: string): string => {
  if (key === "status") return visitStatus[visit.status].label;
  if (key === "date") return `${visit.date} ${visit.time}`;
  if (key === "purpose") return visit.purpose;
  if (key === "site") return visit.site;
  return visit.id;
};

export const createVisitServer = ({ latency = 450 } = {}) => {
  let visits = createVisits();
  let people = crewPeople;
  let failures = 0;

  const listVisits = async ({
    search,
    sort,
    filters,
    cursor,
    pageSize,
    signal,
  }: ServerTableRequest): Promise<ServerTablePage<Visit>> => {
    await pause(latency, signal);
    if (failures > 0) {
      failures -= 1;
      throw new Error("The schedule server did not answer");
    }
    const words = search.toLowerCase();
    const range = decodeDateRange(filters.date?.[0]);
    const matches = visits
      .filter(
        (visit) =>
          `${visit.id} ${visit.purpose} ${visit.site}`
            .toLowerCase()
            .includes(words) &&
          (filters.status?.includes(visit.status) ?? true) &&
          (filters.site?.includes(visit.site) ?? true) &&
          (filters.lead?.includes(visit.leadId) ?? true) &&
          isInDateRange(visit.date, range),
      )
      .sort((a, b) => {
        const key = sort?.key ?? "date";
        const order = sortValue(a, key).localeCompare(sortValue(b, key));
        // The id settles ties, so pages never overlap.
        return (
          (sort?.direction === "desc" ? -order : order) ||
          a.id.localeCompare(b.id)
        );
      });
    const start =
      cursor === null
        ? 0
        : matches.findIndex((visit) => visit.id === cursor) + 1;
    const rows = matches.slice(start, start + pageSize);
    return {
      rows,
      nextCursor:
        start + pageSize < matches.length ? (rows.at(-1)?.id ?? null) : null,
      totalCount: matches.length,
    };
  };

  return {
    listVisits,

    /** The next list request fails. Later ones work again. */
    failNextList: () => {
      failures = 1;
    },

    setStatus: async (ids: readonly string[], status: VisitStatus) => {
      await pause(latency);
      VisitStatusSchema.parse(status);
      visits = visits.map((visit) =>
        ids.includes(visit.id) ? { ...visit, status } : visit,
      );
    },

    setTime: async (id: string, time: VisitTime) => {
      await pause(latency);
      visits = visits.map((visit) =>
        visit.id === id ? { ...visit, ...time } : visit,
      );
    },

    /** One letter takes four times as long, so quick typing makes a race. */
    findCrew: async ({
      search,
      signal,
    }: AsyncComboboxRequest): Promise<readonly SelectOption[]> => {
      await pause(search.length === 1 ? latency * 4 : latency, signal);
      return findPeople(people, search);
    },

    addCrew: async (label: string): Promise<SelectOption> => {
      await pause(latency);
      if (/\d/.test(label))
        throw new Error("A name cannot have numbers in it.");
      const person = { value: `crew-${people.length + 1}`, label };
      people = [...people, person];
      return person;
    },
  };
};

export const visitServer = createVisitServer();
