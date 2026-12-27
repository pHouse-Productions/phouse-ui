"use client";
import { jsx as _jsx } from "react/jsx-runtime";
import { Fragment, useSyncExternalStore } from "react";
/** Holds nodes that draw somewhere else in the tree. */
export const createPortalStore = () => {
    let entries = new Map();
    const listeners = new Set();
    const update = (next) => {
        entries = next;
        listeners.forEach((listener) => listener());
    };
    return {
        getSnapshot: () => entries,
        subscribe: (listener) => {
            listeners.add(listener);
            return () => void listeners.delete(listener);
        },
        set: (id, node) => update(new Map(entries).set(id, node)),
        remove: (id) => {
            const next = new Map(entries);
            next.delete(id);
            update(next);
        },
    };
};
export const PortalHost = ({ store }) => {
    const entries = useSyncExternalStore(store.subscribe, store.getSnapshot);
    return [...entries].map(([id, node]) => _jsx(Fragment, { children: node }, id));
};
