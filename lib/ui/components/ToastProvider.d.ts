import { type ReactNode } from "react";
import { type ToastInput } from "./toastReducer.js";
export type ToastApi = Readonly<{
    /** Queues a toast and returns its id. */
    show: (toast: ToastInput) => string;
    dismiss: (id: string) => void;
    clear: () => void;
}>;
export declare const useToast: () => ToastApi;
export declare const ToastProvider: ({ children }: {
    children: ReactNode;
}) => import("react").JSX.Element;
