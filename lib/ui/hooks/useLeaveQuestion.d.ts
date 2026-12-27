/** Shows a question of your own. Resolves to true to go ahead. */
export type AskToLeave = () => boolean | Promise<boolean>;
/**
 * One open question at a time. Asking again while it is open joins it, so a
 * second back press never stacks a second dialog.
 */
export declare const useLeaveQuestion: (askYourself?: AskToLeave) => {
    isOpen: boolean;
    ask: () => Promise<boolean>;
    answer: (leave: boolean) => void;
};
