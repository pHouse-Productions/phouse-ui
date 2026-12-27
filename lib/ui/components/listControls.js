"use client";
import { useLayoutEffect, useRef, useSyncExternalStore } from "react";
const none = {
    sort: null,
    display: null,
    refresh: null,
    noun: null,
};
/**
 * Joins a `FilterBar` and the `RecordTable` below it. The table owns its sort,
 * columns and refresh, and the bar draws the buttons for them.
 */
export const createListControlsStore = () => {
    let controls = none;
    let openTray = null;
    const listeners = new Set();
    const update = (next) => {
        controls = next;
        listeners.forEach((listener) => listener());
    };
    return {
        getSnapshot: () => controls,
        subscribe: (listener) => {
            listeners.add(listener);
            return () => void listeners.delete(listener);
        },
        publish: update,
        withdraw: () => update(none),
        /** The bar's phone sheet, while there is one. */
        setTray: (open) => {
            openTray = open;
        },
        /** False when no bar can show the sheet. */
        openTray: () => {
            openTray?.();
            return openTray !== null;
        },
    };
};
export const useListControls = (store) => useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot);
/** What the bar draws. Functions change with every render and do not count. */
const describe = ({ sort, display, refresh, noun }) => JSON.stringify([
    sort && [sort.options, sort.value, sort.canReset],
    display && [display.columnOptions, display.shownView, display.isCustomized],
    refresh && refresh.refreshing,
    noun,
]);
/** Hands a table's controls to the bar that shares its filters. */
export const usePublishControls = (store, controls) => {
    const latest = useRef(controls);
    const summary = describe(controls);
    useLayoutEffect(() => {
        latest.current = controls;
    });
    useLayoutEffect(() => {
        if (!store)
            return;
        const { sort, display, refresh, noun } = latest.current;
        // The functions look up the newest ones, so the bar never calls an old one.
        store.publish({
            sort: sort && {
                ...sort,
                onChange: (next) => latest.current.sort?.onChange(next),
            },
            display: display && {
                ...display,
                toggleColumn: (key) => latest.current.display?.toggleColumn(key),
                setView: (view) => latest.current.display?.setView(view),
                reset: () => latest.current.display?.reset(),
            },
            refresh: refresh && {
                ...refresh,
                onRefresh: () => latest.current.refresh?.onRefresh(),
            },
            noun,
        });
    }, [store, summary]);
    useLayoutEffect(() => () => store?.withdraw(), [store]);
};
