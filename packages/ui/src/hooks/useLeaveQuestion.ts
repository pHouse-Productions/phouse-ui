import { useEffect, useEffectEvent, useRef, useState } from "react";

/** Shows a question of your own. Resolves to true to go ahead. */
export type AskToLeave = () => boolean | Promise<boolean>;

type Open = { promise: Promise<boolean>; resolve: (leave: boolean) => void };

/**
 * One open question at a time. Asking again while it is open joins it, so a
 * second back press never stacks a second dialog.
 */
export const useLeaveQuestion = (askYourself?: AskToLeave) => {
  const [isOpen, setOpen] = useState(false);
  const open = useRef<Open | null>(null);

  const answer = (leave: boolean) => {
    open.current?.resolve(leave);
    open.current = null;
    setOpen(false);
  };
  const ask = (): Promise<boolean> => {
    if (open.current) return open.current.promise;
    // Hermes has no `Promise.withResolvers`.
    let resolve: Open["resolve"] = () => undefined;
    const promise = new Promise<boolean>((done) => {
      resolve = done;
    });
    open.current = { promise, resolve };
    if (!askYourself) {
      setOpen(true);
      return promise;
    }
    // A question that breaks must not lose anyone's work.
    const settle = async () => {
      let leave = false;
      try {
        leave = await askYourself();
      } catch {
        // Stays.
      }
      resolve(leave);
      open.current = null;
    };
    void settle();
    return promise;
  };
  const stop = useEffectEvent(() => {
    open.current?.resolve(false);
    open.current = null;
  });
  useEffect(() => () => stop(), []);

  return { isOpen, ask, answer };
};
