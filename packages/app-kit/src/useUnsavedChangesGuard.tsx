import {
  ConfirmDialog,
  useUnsavedChanges,
  type UnsavedChanges,
} from "@phouse/ui";
import { useEffect, useEffectEvent, useRef, type ReactNode } from "react";
import { BackHandler } from "react-native";
import { useBrowserBack } from "./useBrowserBack";

/** What React Navigation blocked, ready to send again. */
export type BlockedNavigation = {
  preventDefault: () => void;
  data: { action: { type: string } };
};

/** The parts of any `useNavigation()` the guard uses, Expo Router's included. */
export type RouterNavigation = {
  dispatch(action: BlockedNavigation["data"]["action"]): void;
  isFocused?(): boolean;
  canGoBack?(): boolean;
  goBack?(): void;
};

/** A `navigation` with the `beforeRemove` event: React Navigation 6 and 7. */
export type GuardedNavigation = RouterNavigation & {
  addListener(
    type: "beforeRemove",
    listener: (event: BlockedNavigation) => void,
  ): () => void;
  setOptions?(options: { gestureEnabled: boolean }): void;
};

/**
 * `usePreventRemove` from your router. Expo Router for SDK 58 and React Navigation
 * 8 have no `beforeRemove` event any more, so they need this.
 */
export type PreventRemoveHook = (
  isPrevented: boolean,
  onPrevented: (event: {
    data: Pick<BlockedNavigation["data"], "action">;
    repeat?: () => void;
  }) => void,
) => (() => void) | void;

type RouterOptions =
  | {
      /** The screen's own `useNavigation()`. Leave it out in a plain web app. */
      navigation?: GuardedNavigation;
      usePreventRemove?: undefined;
    }
  | {
      navigation?: RouterNavigation;
      /** Pass the hook itself, and always the same one. */
      usePreventRemove: PreventRemoveHook;
    };

export type UnsavedChangesGuardOptions = RouterOptions & {
  title?: string;
  description?: string;
  confirmLabel?: string;
  cancelLabel?: string;
};

export type UnsavedChangesGuard = UnsavedChanges & {
  /** The question. Render it once, anywhere on the screen. */
  dialog: ReactNode;
};

const useNoPreventRemove: PreventRemoveHook = () => undefined;

/**
 * Asks before unsaved work is lost, whichever way someone leaves: the browser's
 * Back button, a closed tab, the Android back button, a swipe or your router.
 */
export const useUnsavedChangesGuard = (
  isDirty: boolean,
  options: UnsavedChangesGuardOptions = {},
): UnsavedChangesGuard => {
  const {
    navigation,
    usePreventRemove = useNoPreventRemove,
    title = "Leave without saving?",
    description = "What you changed here is not saved yet.",
    confirmLabel = "Leave",
    cancelLabel = "Keep editing",
  } = options;
  const hasRouterHook = options.usePreventRemove !== undefined;
  const eventNavigation = options.usePreventRemove
    ? undefined
    : options.navigation;
  const unsaved = useUnsavedChanges(isDirty, {
    isActive: () =>
      navigation ? (navigation.isFocused?.() ?? true) : !hasRouterHook,
    onLeave: () => {
      allowLeave();
      if (navigation?.goBack && navigation.canGoBack?.() !== false)
        navigation.goBack();
      else BackHandler.exitApp();
    },
  });

  // Two ways out can fire for one press. The last one is what the person meant.
  const wanted = useRef<(() => void) | null>(null);
  const attempt = (proceed: () => void) => {
    const isAsking = wanted.current !== null;
    wanted.current = proceed;
    if (isAsking) return;
    void unsaved.confirmLeave().then((leave) => {
      const go = wanted.current;
      wanted.current = null;
      if (!leave) return;
      allowLeave();
      go?.();
    });
  };

  useBrowserBack(unsaved.isBlocking, attempt);
  const stopPreventing = usePreventRemove(
    unsaved.isBlocking,
    ({ data, repeat }) =>
      attempt(repeat ?? (() => navigation?.dispatch(data.action))),
  );
  const allowLeave = () => {
    unsaved.allowLeave();
    stopPreventing?.();
    released.current = true;
  };

  const released = useRef(false);
  useEffect(() => {
    released.current = false;
  }, [isDirty]);
  const onBeforeRemove = useEffectEvent((event: BlockedNavigation) => {
    if (!isDirty || released.current) return;
    event.preventDefault();
    attempt(() => navigation?.dispatch(event.data.action));
  });
  useEffect(() => {
    if (!eventNavigation || !isDirty) return;
    // iOS finishes a swipe before anyone can ask, so turn it off meanwhile.
    eventNavigation.setOptions?.({ gestureEnabled: false });
    const unsubscribe = eventNavigation.addListener("beforeRemove", (event) =>
      onBeforeRemove(event),
    );
    return () => {
      unsubscribe();
      eventNavigation.setOptions?.({ gestureEnabled: true });
    };
  }, [eventNavigation, isDirty]);

  return {
    ...unsaved,
    allowLeave,
    dialog: (
      <ConfirmDialog
        visible={unsaved.isConfirming}
        onClose={unsaved.stay}
        onConfirm={unsaved.leave}
        variant="destructive"
        title={title}
        description={description}
        confirmLabel={confirmLabel}
        cancelLabel={cancelLabel}
      />
    ),
  };
};
