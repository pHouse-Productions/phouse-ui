"use client";
import { useEffect, useEffectEvent, useRef, useState } from "react";
/**
 * One open question at a time. Asking again while it is open joins it, so a
 * second back press never stacks a second dialog.
 */
export const useLeaveQuestion = (askYourself) => {
    const [isOpen, setOpen] = useState(false);
    const open = useRef(null);
    const answer = (leave) => {
        open.current?.resolve(leave);
        open.current = null;
        setOpen(false);
    };
    const ask = () => {
        if (open.current)
            return open.current.promise;
        // Hermes has no `Promise.withResolvers`.
        let resolve = () => undefined;
        const promise = new Promise((done) => {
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
            }
            catch {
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
