/** One line to tick in a short list. It looks like an option of a filter. */
export declare const ChoiceRow: ({ role, label, checked, disabled, onPress, testID, }: {
    role: "checkbox" | "radio";
    label: string;
    checked: boolean;
    disabled?: boolean;
    onPress: () => void;
    testID?: string;
}) => import("react").JSX.Element;
