import { act } from "react";

/**
 * Lets promises and the updates they cause finish. The second timer starts after
 * the first, so it also outlasts a timer that an answer started, on a busy computer.
 */
export const settle = async () => {
  for (let round = 0; round < 2; round++)
    await new Promise((done) => setTimeout(done, 2));
};

/** A promise the test settles itself, and lets React catch up with. */
export const createDeferred = <T = void>() => {
  let resolve: (value: T) => void = () => undefined;
  let reject: (error: Error) => void = () => undefined;
  const promise = new Promise<T>((onResolve, onReject) => {
    resolve = onResolve;
    reject = onReject;
  });
  const finish = (run: () => void) =>
    act(async () => {
      run();
      await settle();
    });
  return {
    promise,
    /** For several that settle together, inside one `act` of your own. */
    resolveNow: (value: T) => resolve(value),
    resolve: (value: T) => finish(() => resolve(value)),
    reject: (message: string) => finish(() => reject(new Error(message))),
  };
};
