import { type ReactNode, type Ref } from "react";
import { type ViewInstance } from "react-native";
type Trigger = {
    ref: Ref<ViewInstance>;
    onPress: () => void;
    "aria-expanded": boolean;
    "aria-haspopup": "dialog";
};
/** A button with a small panel: a popover on wide screens, a sheet on phones. */
export declare const ToolPanel: ({ title, trigger, children, testID, }: {
    title: string;
    trigger: (props: Trigger) => ReactNode;
    children: ReactNode;
    testID: string;
}) => import("react").JSX.Element;
export {};
