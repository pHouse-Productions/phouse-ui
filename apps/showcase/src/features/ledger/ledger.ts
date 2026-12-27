import type { RecordColumn } from "@phouse/ui";
import { formatCurrency } from "../../lib/format";

export type Account = {
  id: string;
  code: string;
  name: string;
  depth: number;
  thisMonth: number;
  lastMonth: number;
};

/** A profit and loss report. Groups hold the sum of the accounts under them. */
export const accounts: readonly Account[] = [
  ["4000", "Income", 0, 128400, 117250],
  ["4100", "Service calls", 1, 74900, 69800],
  ["4110", "Emergency visits", 2, 21600, 17300],
  ["4120", "Planned maintenance", 2, 53300, 52500],
  ["4200", "Installations", 1, 53500, 47450],
  ["5000", "Costs", 0, -83120, -79640],
  ["5100", "Crew wages", 1, -51200, -50400],
  ["5200", "Parts and materials", 1, -24870, -22110],
  ["5300", "Vehicles", 1, -7050, -7130],
].map(([code, name, depth, thisMonth, lastMonth]) => ({
  id: String(code),
  code: String(code),
  name: String(name),
  depth: Number(depth),
  thisMonth: Number(thisMonth),
  lastMonth: Number(lastMonth),
}));

const sumTop = (pick: (account: Account) => number) =>
  accounts
    .filter(({ depth }) => depth === 0)
    .reduce((sum, account) => sum + pick(account), 0);

export const totals = {
  name: "Net profit",
  thisMonth: formatCurrency(sumTop((account) => account.thisMonth)),
  lastMonth: formatCurrency(sumTop((account) => account.lastMonth)),
};

const money = (
  key: "thisMonth" | "lastMonth",
  header: string,
): RecordColumn<Account> => ({
  key,
  header,
  type: "number",
  kind: "money",
  sortable: false,
  value: (account) => account[key],
  format: (account) => formatCurrency(account[key]),
  mobile: key === "thisMonth" ? "value" : "meta",
});

export const accountColumns: RecordColumn<Account>[] = [
  {
    key: "name",
    header: "Account",
    sortable: false,
    flex: 2,
    value: (account) => account.name,
    mobile: "title",
  },
  {
    key: "code",
    header: "Code",
    sortable: false,
    value: (account) => account.code,
    mobile: "hidden",
  },
  money("lastMonth", "February"),
  money("thisMonth", "March"),
];

export type Entry = { id: string; memo: string; day: string; amount: number };

export const pageSize = 12;
export const entryCount = 40;
const memos = ["Fuel", "Copper pipe", "Permit fee", "Crane rental", "Filters"];

/** Page `page` of the ledger, from 0. */
export const getEntries = (page: number): Entry[] =>
  Array.from(
    { length: Math.min(pageSize, entryCount - page * pageSize) },
    (_, index) => {
      const number = page * pageSize + index;
      return {
        id: `JE-${1240 - number}`,
        memo: memos[number % memos.length] ?? "",
        day: `2026-03-${String(28 - (number % 28)).padStart(2, "0")}`,
        amount: 120 + ((number * 937) % 4100),
      };
    },
  );

export const entryColumns: RecordColumn<Entry>[] = [
  {
    key: "memo",
    header: "Memo",
    sortable: false,
    value: (entry) => entry.memo,
    mobile: "title",
  },
  {
    key: "id",
    header: "Entry",
    sortable: false,
    value: (entry) => entry.id,
    mobileLabel: "",
  },
  {
    key: "day",
    header: "Date",
    sortable: false,
    type: "date",
    value: (entry) => entry.day,
    mobileLabel: "",
  },
  {
    key: "amount",
    header: "Amount",
    sortable: false,
    type: "number",
    kind: "money",
    value: (entry) => entry.amount,
    format: (entry) => formatCurrency(entry.amount),
    mobile: "value",
  },
];
