import { addDays, type ChartSeries, type StatusTone } from "@phouse/ui";

const start = new Date(2026, 2, 12).getTime();
const quarterHour = 15 * 60_000;

/** The same wobble on every visit, between -1 and 1. */
const wobble = (step: number, seed: number) =>
  Math.sin(step * 0.35 + seed) * 0.6 + Math.sin(step * 1.7 + seed * 3) * 0.4;

const measure = (
  count: number,
  read: (step: number) => number | null,
): ChartSeries["points"] =>
  Array.from({ length: count }, (_, step) => ({
    time: start + step * quarterHour,
    value: read(step),
  }));

export const latency: readonly ChartSeries[] = [
  {
    id: "api",
    label: "API",
    points: measure(
      96,
      (step) => 180 + wobble(step, 1) * 40 + (step > 60 && step < 68 ? 160 : 0),
    ),
  },
  {
    id: "web",
    label: "Web",
    points: measure(96, (step) =>
      step > 30 && step < 38 ? null : 90 + wobble(step, 2) * 20,
    ),
  },
  {
    id: "jobs",
    label: "Jobs",
    points: measure(96, (step) => 280 + wobble(step, 4) * 30),
  },
];

export const uptime: readonly ChartSeries[] = [
  {
    id: "uptime",
    label: "Uptime",
    tone: "success",
    points: measure(96, (step) =>
      step > 40 && step < 46 ? 99.31 : 99.96 + wobble(step, 3) * 0.03,
    ),
  },
];

const perDay = (base: number, seed: number): ChartSeries["points"] =>
  Array.from({ length: 14 }, (_, step) => ({
    time: addDays("2026-03-01", step),
    value: Math.round(base * (1 + wobble(step, seed) * 0.4)),
  }));

export const dailyRequests: readonly ChartSeries[] = [
  { id: "ok", label: "Answered", points: perDay(12_400, 1) },
  {
    id: "failed",
    label: "Failed",
    tone: "danger",
    points: perDay(1_900, 5),
  },
];

const trend = (seed: number) =>
  Array.from({ length: 24 }, (_, step) => 100 + wobble(step, seed) * 30);

export const servers: readonly {
  name: string;
  status: StatusTone;
  statusLabel: string;
  tone: StatusTone;
  trend: readonly (number | null)[];
  latest: string;
}[] = [
  {
    name: "api-toronto-1",
    status: "success",
    statusLabel: "Up",
    tone: "accent",
    trend: trend(1),
    latest: "112 ms",
  },
  {
    name: "web-toronto-2",
    status: "warning",
    statusLabel: "Slow",
    tone: "warning",
    trend: trend(4).map((value, step) =>
      step > 9 && step < 14 ? null : value,
    ),
    latest: "340 ms",
  },
  {
    name: "cache-1",
    status: "success",
    statusLabel: "Up",
    tone: "neutral",
    trend: [4, 4, 4, 4, 4],
    latest: "4 ms",
  },
  {
    name: "backup-1",
    status: "danger",
    statusLabel: "Not answering",
    tone: "danger",
    trend: [],
    latest: "–",
  },
];
