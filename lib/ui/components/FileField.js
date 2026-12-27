"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import CircleAlert from "lucide-react-native/icons/circle-alert";
import FileText from "lucide-react-native/icons/file-text";
import Upload from "lucide-react-native/icons/upload";
import X from "lucide-react-native/icons/x";
import { createElement, useId, useRef, useState, } from "react";
import { ActivityIndicator, Image, Platform, Pressable, View, } from "react-native";
import { useFileField, } from "../hooks/useFileField.js";
import { useLeavingItems } from "../platform/useLeavingItems.js";
import { useDomEvent } from "../platform/useDomEvent.js";
import { useFocusRing, useInteraction } from "../platform/useInteraction.js";
import { webProps } from "../platform/web.js";
import { useSlots } from "../theme/slots.js";
import { createThemedStyles, useTheme } from "../theme/ThemeProvider.js";
import { getDensityScale } from "../tokens/density.js";
import { textSize } from "../tokens/scales.js";
import { Button } from "./Button.js";
import { Collapsible } from "./Collapsible.js";
import { Field } from "./Field.js";
import { formatFileSize, isInFlight, } from "./fileFieldModel.js";
import { IconButton } from "./IconButton.js";
import { SlotIcon } from "./SlotIcon.js";
import { Presence } from "./Presence.js";
import { Text } from "./Text.js";
/** What the browser hands over, in the shape a phone's picker uses. */
const toPickedFiles = (files) => Array.from(files ?? [], (file) => ({
    name: file.name,
    size: file.size,
    mimeType: file.type || undefined,
    file,
}));
/**
 * Drop files or press to pick them. Each one uploads right away, and gets read by
 * AI when you pass `read`.
 */
export const FileField = ({ label, description, error, required, testID = "file-field", styles: slotStyles, style, ...options }) => {
    const styles = useStyles();
    const slot = useSlots("FileField", slotStyles);
    const messageId = useId();
    const field = useFileField(options);
    const rows = useLeavingItems(field.items);
    return (_jsxs(Field, { label: label, required: required, error: error ?? field.notice ?? undefined, messageId: messageId, slots: {
            root: slot("root", undefined, style),
            label: slot("label"),
            message: slot("message"),
        }, children: [_jsx(Dropzone, { field: field, name: label ?? "Files", description: description, accept: options.accept, multiple: options.multiple ?? false, hasOwnPicker: options.onPickFiles !== undefined, disabled: options.disabled ?? false, messageId: error || field.notice ? messageId : undefined, invalid: Boolean(error), slot: slot, testID: testID }), rows.items.length > 0 && (_jsx(View, { role: "list", style: slot("list", styles.list), children: rows.items.map(({ item, isLeaving, isNew }) => (_jsx(Collapsible, { open: !isLeaving, animateOnMount: isNew, onSettled: (open) => {
                        if (!open)
                            rows.remove(item.id);
                    }, children: _jsx(FileRow, { item: item, field: field, readsFiles: options.read !== undefined, disabled: options.disabled ?? false, slot: slot }) }, item.id))) }))] }));
};
/** Files over the box. Only a browser can drop them. */
const useFileDrop = (ref, { canDrop, onDrop, }) => {
    const [isOver, setOver] = useState(false);
    // Every child the pointer crosses sends its own enter and leave.
    const depth = useRef(0);
    const hasFiles = ({ dataTransfer }) => dataTransfer !== null && Array.from(dataTransfer.types).includes("Files");
    useDomEvent(ref, "dragenter", (event) => {
        if (!hasFiles(event))
            return;
        event.preventDefault();
        depth.current += 1;
        setOver(canDrop);
    });
    useDomEvent(ref, "dragover", (event) => {
        if (!hasFiles(event))
            return;
        // Without this the browser opens the file and leaves the page.
        event.preventDefault();
        if (event.dataTransfer)
            event.dataTransfer.dropEffect = canDrop ? "copy" : "none";
    });
    useDomEvent(ref, "dragleave", (event) => {
        if (!hasFiles(event))
            return;
        depth.current = Math.max(0, depth.current - 1);
        if (depth.current === 0)
            setOver(false);
    });
    useDomEvent(ref, "drop", (event) => {
        if (!hasFiles(event))
            return;
        event.preventDefault();
        depth.current = 0;
        setOver(false);
        if (canDrop)
            onDrop(toPickedFiles(event.dataTransfer?.files));
    });
    return isOver && canDrop;
};
const Dropzone = ({ field, name, description, accept, multiple, hasOwnPicker, disabled, invalid, messageId, slot, testID, }) => {
    const { colors } = useTheme();
    const styles = useStyles();
    const zone = useRef(null);
    const input = useRef(null);
    const { hovered, focusVisible, interactionProps } = useInteraction();
    const focusRing = useFocusRing(focusVisible);
    const isBrowser = Platform.OS === "web";
    const usesInput = isBrowser && !hasOwnPicker;
    const canPick = field.canAdd && (usesInput || hasOwnPicker);
    const isOver = useFileDrop(zone, {
        canDrop: field.canAdd,
        onDrop: field.addFiles,
    });
    const isFull = !disabled && !field.canAdd;
    const verb = isBrowser
        ? "Drop files here, or press to choose"
        : "Choose files";
    const oneVerb = isBrowser
        ? "Drop a file here, or press to choose"
        : "Choose a file";
    const prompt = isOver
        ? "Let go to add"
        : isFull
            ? "No room for more files"
            : multiple
                ? verb
                : field.items.length > 0
                    ? "Replace this file"
                    : oneVerb;
    return (_jsxs(View, { ref: zone, children: [usesInput &&
                createElement("input", {
                    ref: input,
                    type: "file",
                    accept,
                    multiple,
                    hidden: true,
                    tabIndex: -1,
                    "aria-hidden": true,
                    "data-testid": `${testID}-input`,
                    onChange: ({ currentTarget }) => {
                        const files = toPickedFiles(currentTarget.files);
                        // So the same file can be picked again after it was removed.
                        currentTarget.value = "";
                        field.addFiles(files);
                    },
                }), _jsxs(Pressable, { ...interactionProps, ...webProps({ "aria-describedby": messageId }), role: "button", "aria-label": `${name}: ${prompt}`, "aria-busy": field.isPicking, accessibilityHint: description, disabled: !canPick || field.isPicking, onPress: () => {
                    if (usesInput)
                        input.current?.click();
                    else
                        void field.pickFiles();
                }, testID: testID, style: slot([
                    "dropzone",
                    isOver && "dropzoneActive",
                    invalid && "dropzoneInvalid",
                    !canPick && "dropzoneDisabled",
                ], [
                    styles.dropzone,
                    hovered && canPick && styles.dropzoneHovered,
                    invalid && styles.dropzoneInvalid,
                    isOver && styles.dropzoneActive,
                    !canPick && styles.dropzoneDisabled,
                    focusRing,
                ]), children: [_jsx(SlotIcon, { icon: Upload, size: 20, color: isOver ? colors.accentText : colors.textMuted, style: slot("icon") }), _jsxs(View, { style: styles.promptText, children: [_jsx(Text, { variant: "label", align: "center", tone: canPick ? "default" : "subtle", style: slot("prompt"), children: prompt }), description && (_jsx(Text, { variant: "caption", align: "center", tone: canPick ? "muted" : "subtle", style: slot("description"), children: description }))] })] })] }));
};
const describeStatus = ({ status, error }, readsFiles) => {
    switch (status) {
        case "uploading":
            return "Uploading";
        case "uploaded":
            return "Uploaded";
        case "uploadFailed":
            return `Upload failed. ${error ?? ""}`.trim();
        case "reading":
            return "Uploaded. AI is reading…";
        case "readFailed":
            return `Uploaded, but not read. ${error ?? ""}`.trim();
        case "ready":
            return readsFiles ? "Uploaded and read" : "Uploaded";
    }
};
const FileRow = ({ item, field, readsFiles, disabled, slot, }) => {
    const { colors } = useTheme();
    const styles = useStyles();
    const { id, name, size, status } = item;
    const uploadFailed = status === "uploadFailed";
    const readFailed = status === "readFailed";
    const picture = field.getPreviewUrl(id);
    const isPicture = picture !== null && item.mimeType?.startsWith("image/");
    return (_jsxs(View, { role: "listitem", testID: `file-${status}`, style: slot(["item", uploadFailed && "itemFailed"], styles.item), children: [_jsxs(View, { style: styles.itemMain, children: [_jsx(View, { style: slot("preview", styles.preview), children: isPicture ? (_jsx(Image, { source: { uri: picture }, accessibilityIgnoresInvertColors: true, alt: "", style: styles.picture })) : uploadFailed ? (_jsx(CircleAlert, { size: 18, color: colors.dangerText, strokeWidth: 2 })) : (_jsx(FileText, { size: 18, color: colors.textMuted, strokeWidth: 2 })) }), _jsxs(View, { style: styles.itemText, children: [_jsx(Text, { numberOfLines: 1, style: slot("itemName", styles.itemName), children: name }), _jsxs(View, { style: styles.statusLine, children: [isInFlight(item) && (_jsx(ActivityIndicator, { size: 12, color: colors.textMuted })), _jsx(Text, { variant: "caption", tone: uploadFailed ? "danger" : readFailed ? "warning" : "muted", role: uploadFailed || readFailed ? "alert" : "status", style: slot("itemStatus", styles.itemStatus), children: [
                                            size !== undefined && formatFileSize(size),
                                            describeStatus(item, readsFiles),
                                        ]
                                            .filter(Boolean)
                                            .join(" · ") })] })] })] }), _jsxs(View, { style: styles.itemActions, children: [uploadFailed && item.source && (_jsx(Presence, { visible: true, children: _jsx(Button, { size: "sm", variant: "outline", "aria-label": `Retry upload of ${name}`, onPress: () => field.retryUpload(id), disabled: disabled, testID: "retry-upload", children: "Retry upload" }) })), readFailed && readsFiles && (_jsx(Presence, { visible: true, children: _jsx(Button, { size: "sm", variant: "outline", "aria-label": `Retry reading ${name}`, onPress: () => field.retryRead(id), disabled: disabled, testID: "retry-read", children: "Retry read" }) })), _jsx(IconButton, { icon: X, size: "sm", "aria-label": `Remove ${name}`, onPress: () => field.removeFile(id), disabled: disabled, testID: "remove-file" })] })] }));
};
const useStyles = createThemedStyles(({ borders, colors, density, radii, spacing, typography }) => {
    const { space } = getDensityScale(density);
    return {
        dropzone: {
            alignItems: "center",
            backgroundColor: colors.surface,
            borderColor: colors.controlBorder,
            borderRadius: radii.md,
            borderStyle: "dashed",
            borderWidth: borders.width,
            gap: spacing.sm,
            justifyContent: "center",
            paddingHorizontal: spacing.lg,
            paddingVertical: space(spacing.xl),
        },
        dropzoneHovered: { backgroundColor: colors.surfaceHover },
        dropzoneActive: {
            backgroundColor: colors.accentSoft,
            borderColor: colors.accent,
            borderStyle: "solid",
        },
        dropzoneInvalid: { borderColor: colors.danger },
        dropzoneDisabled: {
            backgroundColor: colors.surfaceSubtle,
            borderColor: colors.border,
        },
        promptText: { alignItems: "center", gap: spacing.xxs },
        list: { gap: 0 },
        item: {
            alignItems: "center",
            borderBottomColor: colors.border,
            borderBottomWidth: borders.width,
            columnGap: spacing.md,
            flexDirection: "row",
            flexWrap: "wrap",
            justifyContent: "flex-end",
            paddingVertical: space(spacing.sm),
            rowGap: spacing.xs,
        },
        itemMain: {
            alignItems: "center",
            flexBasis: 200,
            flexDirection: "row",
            flexGrow: 1,
            flexShrink: 1,
            gap: spacing.md,
            minWidth: 0,
        },
        preview: {
            alignItems: "center",
            backgroundColor: colors.surfaceSubtle,
            borderRadius: radii.sm,
            flexShrink: 0,
            height: 36,
            justifyContent: "center",
            overflow: "hidden",
            width: 36,
        },
        picture: { height: 36, width: 36 },
        itemText: { flex: 1, gap: spacing.xxs, minWidth: 0 },
        itemName: textSize(typography.control),
        statusLine: {
            alignItems: "center",
            flexDirection: "row",
            gap: spacing.xs,
        },
        itemStatus: { flexShrink: 1 },
        itemActions: {
            alignItems: "center",
            flexDirection: "row",
            gap: spacing.xs,
        },
    };
});
