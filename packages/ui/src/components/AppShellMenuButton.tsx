import Menu from "lucide-react-native/icons/menu";
import { useContext } from "react";
import { useResponsive } from "../platform/useResponsive";
import { useTheme } from "../theme/ThemeProvider";
import { AppShellContext } from "./appShellContext";
import { IconButton, type IconButtonProps } from "./IconButton";

export type AppShellMenuButtonProps = Partial<
  Pick<IconButtonProps, "aria-label" | "styles" | "style" | "testID">
>;

/**
 * Opens the drawer of the `AppShell` around it. It draws nothing beside a sidebar, so
 * it can always be the `leading` of a `ScreenHeader`.
 */
export const AppShellMenuButton = ({
  "aria-label": ariaLabel = "Open navigation menu",
  testID = "app-shell-menu",
  style,
  ...props
}: AppShellMenuButtonProps) => {
  const { mode, triggerProps } = useContext(AppShellContext);
  const { touch } = useResponsive();
  const { spacing } = useTheme();
  if (mode !== "drawer") return null;
  return (
    <IconButton
      {...props}
      {...triggerProps}
      icon={Menu}
      // Large on pointer layouts too, so the target never drops below 44px.
      size={touch ? "md" : "lg"}
      aria-label={ariaLabel}
      // Its icon then starts near the left edge of the text above and below it.
      style={[{ marginHorizontal: -spacing.sm }, style]}
      testID={testID}
    />
  );
};
