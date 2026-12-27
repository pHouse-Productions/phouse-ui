import { useSlots, type SlotProps } from "../theme/slots";
import { PopoverPanel, type PopoverPanelProps } from "./PopoverPanel";

export type PopoverProps = SlotProps<"Popover"> &
  Omit<PopoverPanelProps, "name" | "slot"> & {
    /** Names the panel for screen readers. */
    "aria-label": string;
  };

/**
 * A small panel beside the control that opened it. Focus moves in and comes back, and
 * Escape or a press outside closes it. It has no padding, and does not scroll by
 * itself.
 */
export const Popover = ({
  "aria-label": name,
  styles,
  style,
  ...props
}: PopoverProps) => {
  const slot = useSlots("Popover", styles);
  return (
    <PopoverPanel
      {...props}
      name={name}
      slot={(base) => slot("root", base, style)}
    />
  );
};
