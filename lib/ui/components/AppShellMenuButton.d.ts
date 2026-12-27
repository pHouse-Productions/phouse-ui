import { type IconButtonProps } from "./IconButton.js";
export type AppShellMenuButtonProps = Partial<Pick<IconButtonProps, "aria-label" | "styles" | "style" | "testID">>;
/**
 * Opens the drawer of the `AppShell` around it. It draws nothing beside a sidebar, so
 * it can always be the `leading` of a `ScreenHeader`.
 */
export declare const AppShellMenuButton: ({ "aria-label": ariaLabel, testID, style, ...props }: AppShellMenuButtonProps) => import("react").JSX.Element | null;
