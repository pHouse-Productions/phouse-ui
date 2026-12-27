import { type DialogPanelProps } from "./DialogPanel.js";
import { type DiscardGuardProps } from "./useDiscardGuard.js";
export type DialogProps = DialogPanelProps & DiscardGuardProps;
export declare const Dialog: ({ dirty, dirtyMessage, confirmDiscard, onClose, ...props }: DialogProps) => import("react").JSX.Element;
