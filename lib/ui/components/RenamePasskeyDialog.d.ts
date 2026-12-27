/** Asks for another name, and stays open with a message when saving fails. */
export declare const RenamePasskeyDialog: ({ visible, currentName, onClose, onSave, }: {
    visible: boolean;
    currentName: string;
    onClose: () => void;
    onSave: (name: string) => void | Promise<void>;
}) => import("react").JSX.Element;
