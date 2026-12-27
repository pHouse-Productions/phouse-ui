import { useEffect, useRef, useState, type SetStateAction } from "react";

/**
 * The value and setter for a prop that may be controlled. The owner's value wins
 * when there is one, and every change is reported either way.
 */
export const resolveControllable = <T>(options: {
  controlled: T | undefined;
  own: T;
  setOwn: (value: T) => void;
  onChange: ((value: T) => void) | undefined;
}): readonly [T, (value: T) => void] => {
  const { controlled, own, setOwn, onChange } = options;
  return [
    controlled === undefined ? own : controlled,
    (next) => {
      if (controlled === undefined) setOwn(next);
      onChange?.(next);
    },
  ];
};

export const useControllableState = <T>(
  controlled: T | undefined,
  initial: T,
  onChange: ((value: T) => void) | undefined,
) => {
  const [own, setOwn] = useState(initial);
  return resolveControllable({ controlled, own, setOwn, onChange });
};

/**
 * The same, with a setter that also takes a function of the current value. Two
 * changes in one event both count, as with `useState`.
 */
export const useControllableUpdates = <T extends object | null>(
  controlled: T | undefined,
  initial: T,
  onChange: ((value: T) => void) | undefined,
) => {
  const [value, setValue] = useControllableState(controlled, initial, onChange);
  const latest = useRef(value);
  useEffect(() => {
    latest.current = value;
  });
  const update = (change: SetStateAction<T>) => {
    latest.current =
      typeof change === "function" ? change(latest.current) : change;
    setValue(latest.current);
  };
  return [value, update] as const;
};
