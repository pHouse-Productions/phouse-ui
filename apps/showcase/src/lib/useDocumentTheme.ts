import { useTheme } from "@phouse/ui";
import { useEffect } from "react";
import { Platform } from "react-native";

/** Matches browser chrome, scrollbars and overscroll to the active theme. */
export const useDocumentTheme = () => {
  const { theme } = useTheme();
  useEffect(() => {
    if (Platform.OS !== "web") return;
    const { canvas } = theme.colors;
    document.documentElement.style.colorScheme = theme.scheme;
    document.documentElement.style.backgroundColor = canvas;
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute("content", canvas);
  }, [theme]);
};
