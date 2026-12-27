import { act } from "react";

/** Small lookups shared by component tests. Each `get` throws when missing. */
export const queryTestId = (id: string) =>
  document.querySelector<HTMLElement>(`[data-testid="${id}"]`);

export const getTestId = (id: string): HTMLElement => {
  const element = queryTestId(id);
  if (!element) throw new Error(`Nothing has the test id "${id}".`);
  return element;
};

export const queryRole = (role: string, name: string) =>
  [...document.querySelectorAll<HTMLElement>(`[role="${role}"]`)]
    .concat(role === "button" ? [...document.querySelectorAll("button")] : [])
    .find(
      (element) =>
        (element.getAttribute("aria-label") ?? element.textContent) === name,
    );

export const getRole = (role: string, name: string): HTMLElement => {
  const element = queryRole(role, name);
  if (!element) throw new Error(`No ${role} is named "${name}".`);
  return element;
};

/** Lets timers and promises run, such as a popover measuring its anchor. */
export const wait = (ms = 5) =>
  act(() => new Promise<void>((resolve) => setTimeout(resolve, ms)));
