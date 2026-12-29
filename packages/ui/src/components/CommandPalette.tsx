import { View } from "react-native";
import { useSelect } from "../hooks/useSelect";
import { getKeyLabels, isApplePlatform } from "../keyboard/shortcutModel";
import { useResponsive } from "../platform/useResponsive";
import { isWeb } from "../platform/web";
import { useSlots, type SlotProps, type SlotResolver } from "../theme/slots";
import { createThemedStyles, useTheme } from "../theme/ThemeProvider";
import { groupCommands, matchesCommand, type Command } from "./commandModel";
import { DialogPanel } from "./DialogPanel";
import { OptionList, type ListSlotResolver, type SelectOption } from "./Select";
import { Text } from "./Text";

export type CommandPaletteProps = SlotProps<"CommandPalette"> & {
  visible: boolean;
  onClose: () => void;
  commands: readonly Command[];
  title?: string;
  searchPlaceholder?: string;
  /** Shown while there are no commands at all. */
  emptyText?: string;
};

type CommandOption = SelectOption & { command: Command };

/** Finds and runs a command, with the arrow keys and Enter or with a tap. */
export const CommandPalette = ({
  visible,
  onClose,
  commands,
  title = "Commands",
  searchPlaceholder = "Search commands",
  emptyText = "No commands here.",
  styles: slotStyles,
  style,
}: CommandPaletteProps) => {
  const { colors } = useTheme();
  const styles = useStyles();
  const { height, isWide } = useResponsive();
  const slot = useSlots("CommandPalette", slotStyles);
  // The list starts from the theme's `Select`, as other pickers do.
  const selectSlot = useSlots("Select", undefined);
  const listSlot: ListSlotResolver = (name, base, ownStyle) =>
    slot(name, selectSlot(name, base), ownStyle);

  const ordered = groupCommands(commands);
  const select = useSelect<CommandOption>({
    options: ordered.map((command) => ({
      command,
      value: command.id,
      label: command.label,
      description: command.description,
      group: command.group,
      meta: command.badge,
      disabled: command.disabled,
      leading: command.icon && (
        <command.icon size={16} color={colors.textMuted} strokeWidth={2} />
      ),
      trailing:
        isWeb && isWide && command.shortcut?.trim() ? (
          <Keycaps shortcut={command.shortcut} slot={slot} />
        ) : undefined,
    })),
    value: null,
    startValue: ordered.find(({ disabled }) => !disabled)?.id,
    filter: (options, query) =>
      options.filter(({ command }) => matchesCommand(command, query)),
    onValueChange: (id) => {
      const command = commands.find((item) => item.id === id);
      onClose();
      command?.onSelect();
    },
    isOpen: visible,
    onOpenChange: (open) => {
      if (!open) onClose();
    },
    closeOnSelect: false, // Already closed, before the command runs.
    closeOnEscape: false, // The dialog does this with the focus trap.
  });

  return (
    <DialogPanel
      visible={visible}
      onClose={onClose}
      title={title}
      scrollable={false}
      styles={{
        root: slot("root", undefined, style),
        backdrop: slot("backdrop"),
        header: slot("header"),
        title: slot("title"),
        body: slot("body"),
      }}
    >
      <View
        // One height, so the panel does not jump while someone types.
        style={[styles.list, { height: Math.min(400, height * 0.6) }]}
      >
        <OptionList
          name={title}
          select={select}
          slot={listSlot}
          searchable
          autoFocusSearch
          searchPlaceholder={searchPlaceholder}
          emptyText={commands.length === 0 ? emptyText : undefined}
          renderMark={noMark}
        />
      </View>
    </DialogPanel>
  );
};

/** A command is run, not chosen, so it has no tick. */
const noMark = () => null;

const Keycaps = ({
  shortcut,
  slot,
}: {
  shortcut: string;
  slot: SlotResolver<"CommandPalette">;
}) => {
  const styles = useStyles();
  return (
    <View aria-hidden style={styles.keys}>
      {getKeyLabels(shortcut, isApplePlatform()).map((label) => (
        <View key={label} style={slot("keycap", styles.keycap)}>
          <Text
            variant="caption"
            tone="muted"
            style={slot("keycapLabel", styles.keycapLabel)}
          >
            {label}
          </Text>
        </View>
      ))}
    </View>
  );
};

const useStyles = createThemedStyles(({ borders, colors, radii, spacing }) => ({
  list: {
    borderTopColor: colors.border,
    borderTopWidth: borders.width,
    flexShrink: 1,
  },
  keys: { flexDirection: "row", gap: spacing.xxs },
  keycap: {
    alignItems: "center",
    backgroundColor: colors.surfaceSubtle,
    borderColor: colors.border,
    borderRadius: radii.sm,
    borderWidth: borders.width,
    justifyContent: "center",
    minWidth: 20,
    paddingHorizontal: spacing.xs,
  },
  keycapLabel: { fontWeight: "500", letterSpacing: 0 },
}));
