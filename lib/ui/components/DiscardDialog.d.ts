/** The question a panel with unsaved changes asks before it closes. */
export declare const DiscardDialog: ({ visible, onLeave, onStay, description, }: {
    visible: boolean;
    onLeave: () => void;
    onStay: () => void;
    description?: string;
}) => import("react").JSX.Element;
