"use client";
import { useEffect, useState } from "react";
const tick = 1000;
/** Whole seconds until a deadline. It stays right after the app slept. */
export const useCountdown = () => {
    const [deadline, setDeadline] = useState(null);
    const [now, setNow] = useState(0);
    useEffect(() => {
        if (deadline === null)
            return;
        const timer = setInterval(() => {
            setNow(Date.now());
            if (Date.now() >= deadline)
                setDeadline(null);
        }, tick);
        return () => clearInterval(timer);
    }, [deadline]);
    return {
        secondsLeft: deadline === null ? 0 : Math.max(0, Math.ceil((deadline - now) / tick)),
        start: (seconds) => {
            const start = Date.now();
            setNow(start);
            setDeadline(start + seconds * tick);
        },
        stop: () => setDeadline(null),
    };
};
