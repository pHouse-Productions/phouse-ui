"use client";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { describeError } from "./useLatestState.js";
/**
 * Runs one search at a time. A newer query cancels the older one, and a late
 * answer to an old query is dropped.
 */
export const useLatestSearch = (searchFn) => {
    const [options, setOptions] = useState([]);
    const [isLoading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const running = useRef(null);
    const cancel = () => {
        running.current?.abort();
        running.current = null;
        setLoading(false);
    };
    const run = async (query) => {
        if (!searchFn)
            return;
        running.current?.abort();
        const controller = new AbortController();
        running.current = controller;
        const isLatest = () => running.current === controller;
        setLoading(true);
        setError(null);
        try {
            const found = await searchFn(query, { signal: controller.signal });
            if (isLatest())
                setOptions(found);
        }
        catch (reason) {
            if (isLatest())
                setError(describeError(reason, "The search did not work. Try again."));
        }
        finally {
            if (isLatest())
                setLoading(false);
        }
    };
    const stop = useEffectEvent(() => {
        running.current?.abort();
        running.current = null;
    });
    useEffect(() => () => stop(), []);
    return { options, isLoading, error, run, cancel };
};
