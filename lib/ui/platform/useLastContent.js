"use client";
import { useEffect, useRef } from "react";
const isEmpty = (content) => content === null ||
    content === undefined ||
    content === false ||
    content === "";
/**
 * What to draw while something closes. An owner often drops the content in the
 * same moment, such as an error that is gone, so the last one stays until then.
 */
export const useLastContent = (visible, content) => {
    const last = useRef(content);
    useEffect(() => {
        if (!isEmpty(content))
            last.current = content;
    });
    return visible || !isEmpty(content) ? content : last.current;
};
