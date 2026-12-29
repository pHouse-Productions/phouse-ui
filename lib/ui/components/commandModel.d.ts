import type { IconComponent } from "./icon.js";
export type Command = {
    id: string;
    label: string;
    description?: string;
    /** Heading above it. Commands with the same group are shown together. */
    group?: string;
    icon?: IconComponent;
    /** Short trailing detail, such as "Beta" or a count. */
    badge?: string;
    /**
     * The keys to show, such as "c" or "mod+k". Only a hint: `useKeyboardShortcut` makes
     * them work. Hidden on phones.
     */
    shortcut?: string;
    /** Other words people may search for. */
    keywords?: readonly string[];
    disabled?: boolean;
    /** Runs after the palette starts to close. */
    onSelect: () => void;
};
/** Puts each group in one place, in the order the groups first appear. */
export declare const groupCommands: (commands: readonly Command[]) => Command[];
/** Keeps commands that have every typed word somewhere, in any order. */
export declare const matchesCommand: ({ label, description, group, badge, keywords }: Command, query: string) => boolean;
