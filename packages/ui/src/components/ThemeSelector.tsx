import Monitor from "lucide-react-native/icons/monitor";
import Moon from "lucide-react-native/icons/moon";
import Sun from "lucide-react-native/icons/sun";
import type { ThemeAppearance } from "../tokens/appearance";
import {
  SegmentedControl,
  type SegmentedControlProps,
  type SegmentOption,
} from "./SegmentedControl";

export type ThemeSelectorProps = Pick<
  SegmentedControlProps<ThemeAppearance>,
  "size" | "fullWidth" | "styles" | "style"
> & {
  value: ThemeAppearance;
  onValueChange: (value: ThemeAppearance) => void;
  /** Defaults to "Appearance". */
  "aria-label"?: string;
};

const options: readonly SegmentOption<ThemeAppearance>[] = [
  { value: "system", label: "System", icon: Monitor },
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
];

/** Light, dark, or whatever the device uses. */
export const ThemeSelector = ({
  "aria-label": ariaLabel = "Appearance",
  ...props
}: ThemeSelectorProps) => (
  <SegmentedControl {...props} aria-label={ariaLabel} options={options} />
);
