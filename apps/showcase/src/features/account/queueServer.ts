import { pause } from "./mockAccount";

export type QueueItem = { id: string; site: string; waiting: string };
export type QueuePage = {
  items: readonly QueueItem[];
  nextPage: number | null;
  totalCount: number;
};

/** How the pretend server answers right now. */
export type QueueMode = "loading" | "loaded" | "error" | "forbidden";

const sites = [
  "Harbor Point Tower",
  "Mill Street School",
  "Dock 9 Warehouse",
  "Cedar Clinic",
  "North Library",
];
const pageSize = 4;
const all: readonly QueueItem[] = Array.from({ length: 11 }, (_, index) => ({
  id: `J-${1204 + index}`,
  site: sites[index % sites.length] ?? "Site",
  waiting: `${index + 1} h`,
}));

const getPage = (page: number): QueuePage => ({
  items: all.slice((page - 1) * pageSize, page * pageSize),
  nextPage: page * pageSize < all.length ? page + 1 : null,
  totalCount: all.length,
});

let mode: QueueMode = "loaded";

export const queueServer = {
  firstPage: getPage(1),
  setMode: (next: QueueMode) => {
    mode = next;
  },
  list: async (page: number, signal: AbortSignal): Promise<QueuePage> => {
    if (mode === "loading") await pause(86_400_000, signal);
    await pause(500, signal);
    if (mode === "error")
      throw new Error("The server took too long to answer.");
    if (mode === "forbidden")
      throw Object.assign(new Error("Forbidden"), { status: 403 });
    return getPage(page);
  },
};
