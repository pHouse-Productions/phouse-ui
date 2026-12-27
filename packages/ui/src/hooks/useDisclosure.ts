import { useEffect, useEffectEvent, useId } from "react";
import type { ViewProps } from "react-native";
import { dismissKeyboard } from "../keyboard/keyboard";
import { useControllableState } from "../platform/useControllableState";
import { useDismissLayer } from "../platform/useDismissLayer";
import { webProps } from "../platform/web";

export type UseDisclosureOptions = {
  /** Controls the state. Leave it out to let the hook own it. */
  isOpen?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (isOpen: boolean) => void;
  /**
   * Closes on Escape and the Android back button. Only the newest open layer
   * reacts. Defaults to true. `Dialog`, `BottomSheet` and `Drawer` do this on
   * their own, so turn it off when the state drives one of them.
   */
  closeOnEscape?: boolean;
  /**
   * Closes the phone keyboard when the content opens. Defaults to true. Turn it
   * off for suggestions under a field someone is typing in.
   */
  dismissKeyboardOnOpen?: boolean;
  /** Id of the content. Generated when missing. */
  id?: string;
};

export type DisclosureTriggerProps = {
  onPress: () => void;
  "aria-expanded": boolean;
};

export type DisclosureOverlayOptions = {
  role?: "dialog" | "alertdialog" | "region" | "menu";
  /** Marks everything else as unavailable while the content is open. */
  modal?: boolean;
  "aria-label"?: string;
};

export type Disclosure = {
  isOpen: boolean;
  open: () => void;
  close: () => void;
  toggle: () => void;
  id: string;
  /** Spread on the button that opens and closes the content. */
  getTriggerProps: () => DisclosureTriggerProps;
  /** Spread on the content's root. */
  getOverlayProps: (options?: DisclosureOverlayOptions) => ViewProps;
};

/** Open state for anything that shows and hides. */
export const useDisclosure = ({
  isOpen: controlled,
  defaultOpen = false,
  onOpenChange,
  closeOnEscape = true,
  dismissKeyboardOnOpen = true,
  id: givenId,
}: UseDisclosureOptions = {}): Disclosure => {
  const ownId = useId();
  const id = givenId ?? ownId;
  const [isOpen, setOpen] = useControllableState(
    controlled,
    defaultOpen,
    onOpenChange,
  );
  const open = () => setOpen(true);
  const close = () => setOpen(false);
  const toggle = () => setOpen(!isOpen);
  useDismissLayer({ active: isOpen && closeOnEscape, onDismiss: close });
  const onOpened = useEffectEvent(() => {
    if (dismissKeyboardOnOpen) dismissKeyboard();
  });
  useEffect(() => {
    if (isOpen) onOpened();
  }, [isOpen]);

  return {
    isOpen,
    open,
    close,
    toggle,
    id,
    getTriggerProps: () => ({
      onPress: toggle,
      "aria-expanded": isOpen,
      // The content may not exist while closed.
      ...webProps({ "aria-controls": isOpen ? id : undefined }),
    }),
    getOverlayProps: ({
      role = "region",
      modal = false,
      "aria-label": label,
    } = {}) => ({
      id,
      role,
      "aria-label": label,
      ...(modal && {
        "aria-modal": true,
        accessibilityViewIsModal: true,
        tabIndex: -1,
      }),
    }),
  };
};
