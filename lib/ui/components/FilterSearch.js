"use client";
import { jsx as _jsx } from "react/jsx-runtime";
import Search from "lucide-react-native/icons/search";
import { useEffect, useRef, useState } from "react";
import { Input } from "./Input.js";
/**
 * Text for a search whose value lives somewhere slower, such as the URL. What
 * someone types always wins: the values it sent itself are ignored when they come
 * back late, and any other value came from outside and is shown.
 */
export const useSearchText = ({ value, onChange, debounceMs, clearCount, }) => {
    const [text, setText] = useState(value);
    // The values on their way back, oldest first. The last one is the newest sent.
    const sent = useRef([value]);
    const timer = useRef(undefined);
    useEffect(() => {
        const at = sent.current.indexOf(value);
        if (at >= 0) {
            sent.current = sent.current.slice(at);
            return;
        }
        clearTimeout(timer.current);
        sent.current = [value];
        setText(value);
    }, [value]);
    const seenClears = useRef(clearCount);
    useEffect(() => {
        if (seenClears.current === clearCount)
            return;
        seenClears.current = clearCount;
        clearTimeout(timer.current);
        if (sent.current.at(-1) !== "")
            sent.current = [...sent.current, ""];
        setText("");
    }, [clearCount]);
    const send = (next) => {
        if (next === sent.current.at(-1))
            return;
        sent.current = [...sent.current, next];
        onChange(next);
    };
    // The timer must call the handler of the newest render.
    const latestSend = useRef(send);
    useEffect(() => {
        latestSend.current = send;
    });
    useEffect(() => () => clearTimeout(timer.current), []);
    const change = (typed) => {
        setText(typed);
        clearTimeout(timer.current);
        const next = typed.trim();
        // Clearing the field never waits.
        if (debounceMs <= 0 || next === "")
            return send(next);
        timer.current = setTimeout(() => latestSend.current(next), debounceMs);
    };
    return [text, change];
};
/** The search field of a `FilterBar`. */
export const FilterSearch = ({ placeholder, ...search }) => {
    const [text, change] = useSearchText(search);
    return (_jsx(Input, { size: "toolbar", "aria-label": placeholder, placeholder: placeholder, value: text, onChangeText: change, leftIcon: Search, clearable: true, autoCorrect: false, autoCapitalize: "none", returnKeyType: "search", testID: "filter-search" }));
};
