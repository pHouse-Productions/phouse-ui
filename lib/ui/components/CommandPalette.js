"use client";
import { jsx as _jsx } from "react/jsx-runtime";
import { View } from "react-native";
import { useSelect } from "../hooks/useSelect.js";
import { getKeyLabels, isApplePlatform } from "../keyboard/shortcutModel.js";
import { useResponsive } from "../platform/useResponsive.js";
import { isWeb } from "../platform/web.js";
import { useSlots } from "../theme/slots.js";
import { createThemedStyles, useTheme } from "../theme/ThemeProvider.js";
import { groupCommands, matchesCommand } from "./commandModel.js";
import { DialogPanel } from "./DialogPanel.js";
import { OptionList } from "./Select.js";
import { Text } from "./Text.js";
/** Finds and runs a command, with the arrow keys and Enter or with a tap. */
export const CommandPalette = ({ visible, onClose, commands, title = "Commands", searchPlaceholder = "Search commands", emptyText = "No commands here.", styles: slotStyles, style, }) => {
    const { colors } = useTheme();
    const styles = useStyles();
    const { height, isWide } = useResponsive();
    const slot = useSlots("CommandPalette", slotStyles);
    // The list starts from the theme's `Select`, as other pickers do.
    const selectSlot = useSlots("Select", undefined);
    const listSlot = (name, base, ownStyle) => slot(name, selectSlot(name, base), ownStyle);
    const ordered = groupCommands(commands);
    const select = useSelect({
        options: ordered.map((command) => ({
            command,
            value: command.id,
            label: command.label,
            description: command.description,
            group: command.group,
            meta: command.badge,
            disabled: command.disabled,
            leading: command.icon && (_jsx(command.icon, { size: 16, color: colors.textMuted, strokeWidth: 2 })),
            trailing: isWeb && isWide && command.shortcut?.trim() ? (_jsx(Keycaps, { shortcut: command.shortcut, slot: slot })) : undefined,
        })),
        value: null,
        startValue: ordered.find(({ disabled }) => !disabled)?.id,
        filter: (options, query) => options.filter(({ command }) => matchesCommand(command, query)),
        onValueChange: (id) => {
            const command = commands.find((item) => item.id === id);
            onClose();
            command?.onSelect();
        },
        isOpen: visible,
        onOpenChange: (open) => {
            if (!open)
                onClose();
        },
        closeOnSelect: false, // Already closed, before the command runs.
        closeOnEscape: false, // The dialog does this with the focus trap.
    });
    return (_jsx(DialogPanel, { visible: visible, onClose: onClose, title: title, scrollable: false, styles: {
            root: slot("root", undefined, style),
            backdrop: slot("backdrop"),
            header: slot("header"),
            title: slot("title"),
            body: slot("body"),
        }, children: _jsx(View
        // One height, so the panel does not jump while someone types.
        , { 
            // One height, so the panel does not jump while someone types.
            style: [styles.list, { height: Math.min(400, height * 0.6) }], children: _jsx(OptionList, { name: title, select: select, slot: listSlot, searchable: true, autoFocusSearch: true, searchPlaceholder: searchPlaceholder, emptyText: commands.length === 0 ? emptyText : undefined, renderMark: noMark }) }) }));
};
/** A command is run, not chosen, so it has no tick. */
const noMark = () => null;
const Keycaps = ({ shortcut, slot, }) => {
    const styles = useStyles();
    return (_jsx(View, { "aria-hidden": true, style: styles.keys, children: getKeyLabels(shortcut, isApplePlatform()).map((label) => (_jsx(View, { style: slot("keycap", styles.keycap), children: _jsx(Text, { variant: "caption", tone: "muted", style: slot("keycapLabel", styles.keycapLabel), children: label }) }, label))) }));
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
