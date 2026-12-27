import { useRef, type ReactNode, type Ref } from "react";
import { ScrollView, type ViewInstance } from "react-native";
import { useDisclosure } from "../hooks/useDisclosure";
import { useBreakpoint } from "../platform/useResponsive";
import { useSlots } from "../theme/slots";
import { createThemedStyles } from "../theme/ThemeProvider";
import { BottomSheet } from "./BottomSheet";
import { Button } from "./Button";
import { PopoverPanel } from "./PopoverPanel";

type Trigger = {
  ref: Ref<ViewInstance>;
  onPress: () => void;
  "aria-expanded": boolean;
  "aria-haspopup": "dialog";
};

/** A button with a small panel: a popover on wide screens, a sheet on phones. */
export const ToolPanel = ({
  title,
  trigger,
  children,
  testID,
}: {
  title: string;
  trigger: (props: Trigger) => ReactNode;
  children: ReactNode;
  testID: string;
}) => {
  const styles = useStyles();
  const selectSlot = useSlots("Select", undefined);
  const { isCompact } = useBreakpoint();
  const anchor = useRef<ViewInstance>(null);
  const { isOpen, close, toggle } = useDisclosure({
    closeOnEscape: false, // The panel's own layer does this.
  });
  return (
    <>
      {trigger({
        ref: anchor,
        onPress: toggle,
        "aria-expanded": isOpen,
        "aria-haspopup": "dialog",
      })}
      {isCompact ? (
        <BottomSheet
          visible={isOpen}
          onClose={close}
          title={title}
          scrollable={false}
          footer={<Button onPress={close}>Done</Button>}
        >
          <ScrollView style={styles.scroll}>{children}</ScrollView>
        </BottomSheet>
      ) : (
        <PopoverPanel
          visible={isOpen}
          onClose={close}
          name={title}
          anchor={anchor}
          align="end"
          size={panelSize}
          slot={(base) => selectSlot("popover", base)}
          testID={testID}
        >
          <ScrollView style={styles.scroll}>{children}</ScrollView>
        </PopoverPanel>
      )}
    </>
  );
};

const panelSize = { minWidth: 240, maxHeight: 420 };

const useStyles = createThemedStyles(() => ({
  scroll: { flexGrow: 0, flexShrink: 1 },
}));
