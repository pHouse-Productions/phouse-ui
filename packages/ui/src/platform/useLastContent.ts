import { useEffect, useRef, type ReactNode } from "react";

const isEmpty = (content: ReactNode) =>
  content === null ||
  content === undefined ||
  content === false ||
  content === "";

/**
 * What to draw while something closes. An owner often drops the content in the
 * same moment, such as an error that is gone, so the last one stays until then.
 */
export const useLastContent = (
  visible: boolean,
  content: ReactNode,
): ReactNode => {
  const last = useRef(content);
  useEffect(() => {
    if (!isEmpty(content)) last.current = content;
  });
  return visible || !isEmpty(content) ? content : last.current;
};
