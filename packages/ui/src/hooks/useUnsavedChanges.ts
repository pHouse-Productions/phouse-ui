import { useEffect, useEffectEvent, useRef, useState } from "react";
import { BackHandler, Platform } from "react-native";
import { hasOpenLayer } from "../platform/useDismissLayer";
import { getBrowserWindow } from "../platform/web";
import { useLeaveQuestion, type AskToLeave } from "./useLeaveQuestion";

export type UseUnsavedChangesOptions = {
  /**
   * Shows your own question and resolves to true to leave. Without it, draw a
   * dialog while `isConfirming` and call `leave` or `stay`.
   */
  confirm?: AskToLeave;
  /**
   * Goes back after the Android back button and a "yes". Defaults to closing the
   * app, which is what Android does when nothing else handles the button.
   */
  onLeave?: () => void;
  /** Return false to leave the back button alone, such as behind another screen. */
  isActive?: () => boolean;
};

export type UnsavedChanges = {
  isDirty: boolean;
  /** True while leaving would ask. False again once someone said "leave". */
  isBlocking: boolean;
  /** The question is open and waits for `leave` or `stay`. */
  isConfirming: boolean;
  /**
   * Call it before your own navigation. Resolves to true right away when nothing
   * is unsaved, and otherwise after the person decides.
   */
  confirmLeave: () => Promise<boolean>;
  leave: () => void;
  stay: () => void;
  /** Stops asking, for example right after a save. A new edit asks again. */
  allowLeave: () => void;
};

/**
 * Asks before unsaved work is lost: when a browser tab closes or reloads, and on
 * the Android back button. It knows no router. `useUnsavedChangesGuard` in
 * app-kit adds the browser's back button and screen navigation.
 */
export const useUnsavedChanges = (
  isDirty: boolean,
  { confirm, onLeave, isActive }: UseUnsavedChangesOptions = {},
): UnsavedChanges => {
  const question = useLeaveQuestion(confirm);
  // The ref answers at once, for a screen that leaves right after a save. The
  // state lets a router's own guard follow along.
  const released = useRef(false);
  const [isReleased, setReleased] = useState(false);
  const allowLeave = () => {
    released.current = true;
    setReleased(true);
  };
  const [wasDirty, setWasDirty] = useState(isDirty);
  if (isDirty !== wasDirty) {
    setWasDirty(isDirty);
    setReleased(false);
  }
  useEffect(() => {
    released.current = false;
  }, [isDirty]);

  const mustAsk = () => isDirty && !released.current;
  const confirmLeave = async (): Promise<boolean> => {
    if (!mustAsk()) return true;
    const leave = await question.ask();
    // Leaving can pass through several exits. One "yes" covers them all.
    if (leave) allowLeave();
    return leave;
  };

  const onUnload = useEffectEvent((event: BeforeUnloadEvent) => {
    if (!mustAsk()) return;
    event.preventDefault();
    // Older browsers show their question only for a set `returnValue`.
    event.returnValue = true;
  });
  const onBack = useEffectEvent((): boolean => {
    // An open dialog or drawer closes first, and asks for itself.
    if (hasOpenLayer() || !mustAsk() || isActive?.() === false) return false;
    void confirmLeave().then((leave) => {
      if (leave) (onLeave ?? BackHandler.exitApp)();
    });
    return true;
  });

  useEffect(() => {
    if (!isDirty) return;
    if (Platform.OS === "web") {
      const browser = getBrowserWindow();
      if (!browser) return;
      const listener = (event: BeforeUnloadEvent) => onUnload(event);
      browser.addEventListener("beforeunload", listener);
      return () => browser.removeEventListener("beforeunload", listener);
    }
    const subscription = BackHandler.addEventListener("hardwareBackPress", () =>
      onBack(),
    );
    return () => subscription.remove();
  }, [isDirty]);

  return {
    isDirty,
    isBlocking: isDirty && !isReleased,
    isConfirming: question.isOpen,
    confirmLeave,
    leave: () => question.answer(true),
    stay: () => question.answer(false),
    allowLeave,
  };
};
