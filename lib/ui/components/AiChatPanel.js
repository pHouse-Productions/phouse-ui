"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import Check from "lucide-react-native/icons/check";
import CircleAlert from "lucide-react-native/icons/circle-alert";
import SendHorizontal from "lucide-react-native/icons/send-horizontal";
import Square from "lucide-react-native/icons/square";
import { Fragment, useEffect, useRef } from "react";
import { ActivityIndicator, Pressable, ScrollView, View, } from "react-native";
import { useAiChat, } from "../hooks/useAiChat.js";
import { keyboardScrollProps } from "../keyboard/keyboard.js";
import { KeyboardStickyFooter } from "../keyboard/KeyboardStickyFooter.js";
import { useFocusRing, useInteraction } from "../platform/useInteraction.js";
import { useResponsive } from "../platform/useResponsive.js";
import { isSendKey } from "../platform/web.js";
import { useSlots } from "../theme/slots.js";
import { createThemedStyles, useTheme } from "../theme/ThemeProvider.js";
import { getDensityScale } from "../tokens/density.js";
import { getControlHeight } from "../tokens/scales.js";
import { shouldFollowEnd, } from "./aiChatModel.js";
import { Banner } from "./Banner.js";
import { Button } from "./Button.js";
import { Collapsible } from "./Collapsible.js";
import { Drawer } from "./Drawer.js";
import { HitlActionCard } from "./HitlActionCard.js";
import { IconButton } from "./IconButton.js";
import { TextArea } from "./Input.js";
import { Presence } from "./Presence.js";
import { Heading, Text } from "./Text.js";
/**
 * A conversation with an assistant. It shows what the assistant is doing, and
 * asks before anything is changed or sent.
 */
export const AiChatPanel = (props) => {
    const { title = "Assistant", description, suggestions = [], placeholder = "Ask a question or describe a task", renderMessageContent, headerSlot, contextSlot, composerExtras, renderComposer, renderActionCard, onEditAction, onAskAgainAction, onStop, maxLength, styles: slotStyles, style, } = props;
    const styles = useStyles();
    const slot = useSlots("AiChatPanel", slotStyles);
    // Out here, so closing the overlay keeps the conversation and the draft.
    const chat = useAiChat(props);
    const isOverlay = props.presentation === "overlay";
    const content = (_jsx(ChatContent, { chat: chat, suggestions: suggestions, placeholder: placeholder, safeArea: props.presentation !== "overlay" && props.safeArea === true, isOverlay: isOverlay, renderMessageContent: renderMessageContent, contextSlot: contextSlot, composerExtras: composerExtras, renderComposer: renderComposer, renderActionCard: renderActionCard, onEditAction: onEditAction, onAskAgainAction: onAskAgainAction, canStop: onStop !== undefined, maxLength: maxLength, slot: slot }));
    if (isOverlay)
        return (_jsx(Drawer, { visible: props.visible, onClose: props.onClose, title: title, description: description, headerAccessory: headerSlot && (_jsx(View, { style: slot("headerSlot", styles.headerSlotOverlay), testID: "chat-header-slot", children: headerSlot })), scrollable: false, size: "full", style: slot("root", undefined, style), children: content }));
    return (_jsxs(View, { role: "region", "aria-label": title, style: slot("root", styles.panel, style), children: [_jsx(View, { style: slot("header", styles.header), children: _jsxs(View, { style: styles.headerRow, children: [_jsxs(View, { style: styles.headerText, children: [_jsx(Heading, { level: 2, variant: "section", style: slot("title"), children: title }), description && (_jsx(Text, { variant: "label", tone: "muted", style: slot("description", styles.description), children: description }))] }), headerSlot && (_jsx(View, { style: slot("headerSlot", styles.headerSlot), testID: "chat-header-slot", children: headerSlot }))] }) }), content] }));
};
const ChatContent = ({ chat, suggestions, placeholder, safeArea, isOverlay, renderMessageContent, contextSlot, composerExtras, renderComposer, renderActionCard, onEditAction, onAskAgainAction, canStop, maxLength, slot, }) => {
    const styles = useStyles();
    const { touch } = useResponsive();
    const listRef = useRef(null);
    // Follow new messages, unless someone scrolled up to read.
    const followsEnd = useRef(true);
    const lastOffset = useRef(0);
    const send = (text) => {
        followsEnd.current = true;
        void chat.send(text);
    };
    const { density, motion, spacing } = useTheme();
    const gap = getDensityScale(density).space(spacing.lg);
    // Messages from before are in place. Only new ones move in.
    const wasShown = useRef(false);
    useEffect(() => {
        wasShown.current = true;
    }, []);
    const isThinking = chat.isStreaming && chat.messages.at(-1)?.role === "user";
    const isEmpty = chat.messages.length === 0;
    return (_jsxs(View, { style: styles.fill, children: [contextSlot && (_jsx(View, { style: slot("context", [
                    styles.context,
                    isOverlay && styles.contextOverlay,
                ]), testID: "chat-context-slot", children: contextSlot })), _jsxs(ScrollView, { ...keyboardScrollProps, ref: listRef, style: styles.fill, contentContainerStyle: slot("messages", [
                    styles.messages,
                    isOverlay && styles.messagesOverlay,
                ]), scrollEventThrottle: 100, onScroll: ({ nativeEvent: { contentOffset, contentSize, layoutMeasurement }, }) => {
                    followsEnd.current = shouldFollowEnd({
                        follows: followsEnd.current,
                        lastOffset: lastOffset.current,
                        offset: contentOffset.y,
                        viewHeight: layoutMeasurement.height,
                        contentHeight: contentSize.height,
                    });
                    lastOffset.current = contentOffset.y;
                }, onContentSizeChange: () => {
                    if (followsEnd.current)
                        listRef.current?.scrollToEnd({ animated: false });
                }, children: [_jsx(View, { role: "log", "aria-label": "Conversation", style: styles.log, children: chat.messages.map((message) => (_jsx(Presence, { visible: true, animateOnMount: wasShown.current, from: { opacity: 0, translateY: motion.distance.slide }, children: _jsx(ChatMessage, { message: message, chat: chat, renderMessageContent: renderMessageContent, renderActionCard: renderActionCard, onEditAction: onEditAction, onAskAgainAction: onAskAgainAction, slot: slot }) }, message.id))) }), _jsx(Collapsible, { open: isThinking, gap: gap, unmountOnCollapse: true, children: isThinking && (_jsx(Text, { variant: "label", tone: "subtle", role: "status", children: "Thinking\u2026" })) }), _jsx(Collapsible, { open: Boolean(chat.error), gap: gap, unmountOnCollapse: true, children: chat.error && (_jsx(Banner, { tone: "danger", title: chat.error, action: _jsx(Button, { size: "sm", variant: "outline", onPress: () => {
                                    followsEnd.current = true;
                                    void chat.retry();
                                }, testID: "chat-retry", children: "Try again" }) })) }), isEmpty && suggestions.length > 0 && (_jsx(View, { role: "group", "aria-label": "Suggestions", style: slot("suggestions", styles.suggestions), children: suggestions.map((suggestion) => (_jsx(SuggestionChip, { label: suggestion, slot: slot, onPress: () => send(suggestion) }, suggestion))) }))] }), _jsx(KeyboardStickyFooter, { safeArea: safeArea, style: slot("composer", isOverlay && styles.composerOverlay), children: renderComposer ? (renderComposer({
                    draft: chat.draft,
                    setDraft: chat.setDraft,
                    send,
                    canSend: chat.canSend,
                    isStreaming: chat.isStreaming,
                    placeholder,
                    extras: composerExtras,
                    maxLength,
                    stop: canStop ? chat.stop : undefined,
                })) : (_jsxs(View, { style: styles.composerStack, children: [_jsxs(View, { style: styles.composerRow, children: [_jsx(TextArea, { "aria-label": "Message", placeholder: placeholder, value: chat.draft, onChangeText: chat.setDraft, rows: 2, maxLength: maxLength, style: styles.composerInput, testID: "chat-input", onKeyPress: (event) => {
                                        // Phones send with the button, so Return can add a line.
                                        if (touch || !isSendKey(event))
                                            return;
                                        event.preventDefault();
                                        if (chat.canSend)
                                            send();
                                    } }), canStop && chat.isStreaming ? (_jsx(IconButton, { icon: Square, variant: "outline", "aria-label": "Stop the reply", onPress: chat.stop, testID: "chat-stop" })) : (_jsx(IconButton, { icon: SendHorizontal, variant: "primary", "aria-label": "Send message", onPress: () => send(), disabled: !chat.canSend, testID: "chat-send" }))] }), maxLength !== undefined &&
                            chat.draft.length >= maxLength * showsCountFrom && (_jsx(Text, { variant: "caption", tone: chat.draft.length > maxLength ? "danger" : "muted", style: slot("characterCount"), testID: "chat-character-count", children: `${chat.draft.length} of ${maxLength} characters` })), composerExtras && (_jsx(View, { style: slot("composerExtras", styles.composerExtras), testID: "chat-composer-extras", children: composerExtras }))] })) })] }));
};
/** The part of `maxLength` from where the count helps someone finish. */
const showsCountFrom = 0.8;
const statusWords = {
    streaming: "Writing…",
    complete: undefined,
    failed: "Failed",
    stopped: "Stopped",
    partial: "Incomplete",
};
const MessageStatus = ({ message: { status = "complete", statusNote }, slot, }) => {
    const words = [statusWords[status], statusNote].filter(Boolean).join(" · ");
    if (words === "")
        return null;
    return (_jsx(Text, { variant: "caption", role: "status", tone: status === "failed"
            ? "danger"
            : status === "partial"
                ? "warning"
                : "muted", style: slot("messageStatus"), testID: `message-status-${status}`, children: words }));
};
const ChatMessage = ({ message, chat, renderMessageContent, renderActionCard, onEditAction, onAskAgainAction, slot, }) => {
    const styles = useStyles();
    const { role, text, toolCalls = [], actions = [] } = message;
    const customContent = renderMessageContent?.(message);
    const hasEnded = message.status !== undefined && message.status !== "streaming";
    if (role === "user")
        return (_jsxs(View, { "aria-label": `You said: ${text ?? ""}`, style: slot("userMessage", styles.userMessage), children: [customContent !== undefined ? (customContent) : (_jsx(Text, { style: slot("userText", styles.messageText), children: text })), _jsx(MessageStatus, { message: message, slot: slot })] }));
    return (_jsxs(View, { style: slot("assistantMessage", styles.assistantMessage), children: [toolCalls.length > 0 && (_jsx(View, { style: styles.toolCalls, children: toolCalls.map((toolCall) => (_jsx(ToolCallPill, { toolCall: toolCall, hasEnded: hasEnded, slot: slot }, toolCall.id))) })), customContent !== undefined
                ? customContent
                : text && (_jsx(Text, { selectable: true, style: slot("assistantText", styles.messageText), children: text })), _jsx(MessageStatus, { message: message, slot: slot }), actions.map((action) => {
                const handleApprove = async (target, approval) => {
                    // The card keeps its tick for a retry when this throws.
                    if (!(await chat.approveAction(target.id, approval)))
                        throw new Error("The action did not run.");
                };
                const handleReject = async (target) => {
                    await chat.rejectAction(target.id);
                };
                const handleEdit = onEditAction
                    ? () => onEditAction(action)
                    : undefined;
                const defaultCard = (_jsx(HitlActionCard, { action: action, collapseDetails: true, onApprove: handleApprove, onReject: handleReject, onEdit: handleEdit, onAskAgain: onAskAgainAction }, action.id));
                return renderActionCard ? (_jsx(Fragment, { children: renderActionCard({
                        action,
                        message,
                        onApprove: handleApprove,
                        onReject: handleReject,
                        onEdit: handleEdit,
                        defaultCard,
                    }) }, action.id)) : (defaultCard);
            })] }));
};
const toolCallWords = {
    running: "in progress",
    done: "done",
    error: "failed",
};
const ToolCallPill = ({ toolCall: { label, status }, hasEnded, slot, }) => {
    const { colors } = useTheme();
    const styles = useStyles();
    const failed = status === "error";
    const wasCutOff = status === "running" && hasEnded;
    return (_jsxs(View, { role: "status", "aria-label": `${label} ${wasCutOff ? "stopped" : toolCallWords[status]}`, testID: `tool-call-${status}`, style: slot("toolCall", [
            styles.toolCall,
            failed && { backgroundColor: colors.dangerSoft },
        ]), children: [wasCutOff ? (_jsx(Square, { size: 12, color: colors.textMuted, strokeWidth: 2 })) : status === "running" ? (_jsx(ActivityIndicator, { size: 12, color: colors.textMuted })) : failed ? (_jsx(CircleAlert, { size: 14, color: colors.dangerText, strokeWidth: 2 })) : (_jsx(Check, { size: 14, color: colors.successText, strokeWidth: 2.5 })), _jsx(Text, { variant: "caption", tone: failed ? "danger" : "muted", style: slot("toolCallLabel", styles.toolCallLabel), children: label })] }));
};
const SuggestionChip = ({ label, slot, onPress, }) => {
    const { density } = useTheme();
    const styles = useStyles();
    const { touch } = useResponsive();
    const { hovered, focusVisible, interactionProps } = useInteraction();
    const focusRing = useFocusRing(focusVisible);
    const frame = slot("suggestion", [
        styles.suggestion,
        { minHeight: getControlHeight("md", touch, density) },
        hovered && styles.suggestionHovered,
        focusRing,
    ]);
    return (_jsx(Pressable, { ...interactionProps, role: "button", "aria-label": label, onPress: onPress, style: frame, testID: "chat-suggestion", children: _jsx(Text, { variant: "label", children: label }) }));
};
const useStyles = createThemedStyles(({ borders, colors, density, radii, spacing, typography }) => {
    const { space } = getDensityScale(density);
    const edge = space(spacing.lg);
    return {
        panel: {
            backgroundColor: colors.surface,
            borderColor: colors.border,
            borderRadius: radii.lg,
            borderWidth: borders.width,
            flex: 1,
            minHeight: 0,
            overflow: "hidden",
        },
        fill: { flex: 1, minHeight: 0 },
        header: {
            borderBottomColor: colors.border,
            borderBottomWidth: borders.width,
            paddingHorizontal: edge,
            paddingVertical: space(spacing.md),
        },
        headerRow: {
            alignItems: "flex-start",
            flexDirection: "row",
            gap: spacing.sm,
            justifyContent: "space-between",
        },
        headerText: { flex: 1, gap: spacing.xxs, minWidth: 0 },
        headerSlot: {
            alignItems: "center",
            flexDirection: "row",
            flexShrink: 0,
            gap: spacing.xs,
        },
        headerSlotOverlay: {
            alignItems: "center",
            flexDirection: "row",
            flexWrap: "wrap",
            gap: spacing.xs,
            marginTop: spacing.xs,
        },
        context: {
            backgroundColor: colors.surfaceSubtle,
            borderBottomColor: colors.border,
            borderBottomWidth: borders.width,
            paddingHorizontal: edge,
            paddingVertical: space(spacing.sm),
        },
        contextOverlay: { paddingHorizontal: space(spacing.xl) },
        description: { fontWeight: "400" },
        messages: { flexGrow: 1, gap: edge, padding: edge },
        messagesOverlay: { paddingHorizontal: space(spacing.xl), paddingTop: 0 },
        composerOverlay: { paddingHorizontal: space(spacing.xl) },
        log: { gap: edge },
        userMessage: {
            alignSelf: "flex-end",
            backgroundColor: colors.surfaceSubtle,
            // Some dark themes give the drawer the same shade.
            borderColor: colors.border,
            borderWidth: borders.width,
            borderRadius: radii.lg,
            maxWidth: "85%",
            paddingHorizontal: space(spacing.md),
            paddingVertical: space(spacing.sm),
        },
        assistantMessage: { alignSelf: "stretch", gap: space(spacing.md) },
        messageText: {
            fontSize: typography.control.fontSize,
            // Prose reads better with a little more air than a label.
            lineHeight: typography.control.lineHeight + 1,
        },
        toolCalls: { alignItems: "flex-start", gap: spacing.xs },
        toolCall: {
            alignItems: "center",
            backgroundColor: colors.surfaceSubtle,
            borderColor: colors.border,
            borderWidth: borders.width,
            borderRadius: radii.full,
            flexDirection: "row",
            gap: 6,
            maxWidth: "100%",
            minHeight: 26,
            paddingHorizontal: 10,
            paddingVertical: spacing.xs,
        },
        toolCallLabel: { flexShrink: 1, letterSpacing: 0 },
        suggestions: { gap: spacing.sm, marginTop: "auto" },
        suggestion: {
            alignSelf: "flex-start",
            borderColor: colors.borderStrong,
            borderRadius: radii.md,
            borderWidth: borders.width,
            justifyContent: "center",
            maxWidth: "100%",
            paddingHorizontal: space(spacing.md),
            paddingVertical: spacing.sm,
        },
        suggestionHovered: { backgroundColor: colors.surfaceHover },
        composerStack: { gap: spacing.sm },
        composerRow: {
            alignItems: "flex-end",
            flexDirection: "row",
            gap: spacing.sm,
        },
        composerExtras: {
            alignItems: "center",
            flexDirection: "row",
            flexWrap: "wrap",
            gap: spacing.sm,
            justifyContent: "space-between",
        },
        composerInput: { flex: 1 },
    };
});
