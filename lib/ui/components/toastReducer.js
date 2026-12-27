"use client";
export const maxVisibleToasts = 3;
export const defaultToastDuration = 5000;
export const createToast = (id, input) => ({
    id,
    title: input.title,
    description: input.description,
    tone: input.tone ?? "info",
    duration: input.duration === undefined ? defaultToastDuration : input.duration,
    ...(input.styles && { styles: input.styles }),
    ...(input.style ? { style: input.style } : {}),
});
export const toastReducer = (state, action) => {
    switch (action.type) {
        case "enqueue":
            return state.some(({ id }) => id === action.toast.id)
                ? state
                : [...state, action.toast];
        case "dismiss":
            return state.filter(({ id }) => id !== action.id);
        case "clear":
            return [];
    }
};
export const getVisibleToasts = (state, max = maxVisibleToasts) => state.slice(0, max);
