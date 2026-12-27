import type { SelectOption } from "@phouse/ui";
import { pause } from "../../lib/pause";

const trades = ["Mechanical", "Electrical", "Facilities"];

/** Fictional crew members. */
export const crewPeople: readonly SelectOption[] = [
  "Amara Osei",
  "Ben Castillo",
  "Bianca Rossi",
  "Chen Wei",
  "Dalia Haddad",
  "Diego Alvarez",
  "Emeka Nwosu",
  "Farah Siddiqui",
  "Greta Lindqvist",
  "Hassan Karimi",
  "Ingrid Solberg",
  "Jonas Weber",
  "Kavya Menon",
  "Marta Kowalska",
  "Nadia Petrov",
  "Oren Levi",
  "Priya Raman",
  "Tomas Novak",
].map((label, index) => ({
  value: `crew-${index + 1}`,
  label,
  description: trades[index % trades.length],
}));

export const getPersonName = (id: string): string =>
  crewPeople.find(({ value }) => value === id)?.label ?? id;

/** The first eight matches, as a server with a long list would answer. */
export const findPeople = (
  people: readonly SelectOption[],
  search: string,
): SelectOption[] =>
  people
    .filter(({ label }) =>
      label.toLowerCase().includes(search.trim().toLowerCase()),
    )
    .slice(0, 8);

/** A pretend request. It takes a moment, and stops when it is cancelled. */
export const searchCrew = async (
  search: string,
  { signal }: { signal: AbortSignal },
): Promise<SelectOption[]> => {
  await pause(450, signal);
  return findPeople(crewPeople, search);
};
