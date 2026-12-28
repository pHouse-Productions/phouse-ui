import Check from "lucide-react-native/icons/check";
import CircleAlert from "lucide-react-native/icons/circle-alert";
import SendHorizontal from "lucide-react-native/icons/send-horizontal";
import Square from "lucide-react-native/icons/square";
import { Fragment, useEffect, useRef, type ReactNode } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  View,
  type ScrollViewInstance,
} from "react-native";
import {
  useAiChat,
  type AiChat,
  type UseAiChatOptions,
} from "../hooks/useAiChat";
import { keyboardScrollProps } from "../keyboard/keyboard";
import { KeyboardStickyFooter } from "../keyboard/KeyboardStickyFooter";
import { useFocusRing, useInteraction } from "../platform/useInteraction";
import { useResponsive } from "../platform/useResponsive";
import { isSendKey } from "../platform/web";
import { useSlots, type SlotProps, type SlotResolver } from "../theme/slots";
import { createThemedStyles, useTheme } from "../theme/ThemeProvider";
import { getDensityScale } from "../tokens/density";
import { getControlHeight } from "../tokens/scales";
import {
  shouldFollowEnd,
  type AiAction,
  type AiChatMessage,
  type AiChatMessageStatus,
  type AiToolCall,
} from "./aiChatModel";
import { Banner } from "./Banner";
import { Button } from "./Button";
import { Collapsible } from "./Collapsible";
import { Drawer } from "./Drawer";
import { HitlActionCard } from "./HitlActionCard";
import { IconButton } from "./IconButton";
import { TextArea } from "./Input";
import { Presence } from "./Presence";
import { Heading, Text } from "./Text";

export type AiChatActionRenderProps = {
  action: AiAction;
  message: AiChatMessage;
  onApprove: (
    action: AiAction,
    approval: { acknowledged: boolean },
  ) => Promise<void>;
  onReject: (action: AiAction) => Promise<void>;
  onEdit?: () => void;
  defaultCard: ReactNode;
};

export type AiChatComposerRenderProps = {
  draft: string;
  setDraft: (value: string) => void;
  send: (text?: string) => void;
  canSend: boolean;
  isStreaming: boolean;
  placeholder: string;
  extras?: ReactNode;
  maxLength?: number;
  /** Stops the reply. Set when the panel has `onStop`. */
  stop?: () => void;
};

export type AiChatPanelProps = SlotProps<"AiChatPanel"> &
  UseAiChatOptions & {
    title?: string;
    description?: string;
    /** Questions to start with, shown while the conversation is empty. */
    suggestions?: readonly string[];
    placeholder?: string;
    /** Custom content renderer for messages (e.g., Markdown and links). Return undefined to use the default text renderer. */
    renderMessageContent?: (message: AiChatMessage) => ReactNode;
    /** Extra controls placed in the panel header (embedded or overlay). */
    headerSlot?: ReactNode;
    /** Pinned context bar rendered above the scrollable message list. */
    contextSlot?: ReactNode;
    /** Extra controls below the composer input (e.g., voice/mic button, recording bar, char count). */
    composerExtras?: ReactNode;
    /** Replaces the default composer inside the sticky footer. */
    renderComposer?: (props: AiChatComposerRenderProps) => ReactNode;
    /** Customizes or wraps HITL action cards inside assistant messages. */
    renderActionCard?: (props: AiChatActionRenderProps) => ReactNode;
    /** Asks for a new proposal, for an action that can no longer run. */
    onAskAgainAction?: (action: AiAction) => void;
  } & (
    | {
        /** Fills its parent, which needs a height. */
        presentation?: "embedded";
        /** Set true when the panel reaches the bottom of the screen. */
        safeArea?: boolean;
      }
    | {
        /** A side drawer on wide screens and a full sheet on phones. */
        presentation: "overlay";
        visible: boolean;
        onClose: () => void;
      }
  );

/**
 * A conversation with an assistant. It shows what the assistant is doing, and
 * asks before anything is changed or sent.
 */
export const AiChatPanel = (props: AiChatPanelProps) => {
  const {
    title = "Assistant",
    description,
    suggestions = [],
    placeholder = "Ask a question or describe a task",
    renderMessageContent,
    headerSlot,
    contextSlot,
    composerExtras,
    renderComposer,
    renderActionCard,
    onEditAction,
    onAskAgainAction,
    onStop,
    maxLength,
    styles: slotStyles,
    style,
  } = props;
  const styles = useStyles();
  const slot = useSlots("AiChatPanel", slotStyles);
  // Out here, so closing the overlay keeps the conversation and the draft.
  const chat = useAiChat(props);
  const isOverlay = props.presentation === "overlay";
  const content = (
    <ChatContent
      chat={chat}
      suggestions={suggestions}
      placeholder={placeholder}
      safeArea={props.presentation !== "overlay" && props.safeArea === true}
      isOverlay={isOverlay}
      renderMessageContent={renderMessageContent}
      contextSlot={contextSlot}
      composerExtras={composerExtras}
      renderComposer={renderComposer}
      renderActionCard={renderActionCard}
      onEditAction={onEditAction}
      onAskAgainAction={onAskAgainAction}
      canStop={onStop !== undefined}
      maxLength={maxLength}
      slot={slot}
    />
  );
  if (isOverlay)
    return (
      <Drawer
        visible={props.visible}
        onClose={props.onClose}
        title={title}
        description={description}
        headerAccessory={
          headerSlot && (
            <View
              style={slot("headerSlot", styles.headerSlotOverlay)}
              testID="chat-header-slot"
            >
              {headerSlot}
            </View>
          )
        }
        scrollable={false}
        size="full"
        style={slot("root", undefined, style)}
      >
        {content}
      </Drawer>
    );
  return (
    <View
      role="region"
      aria-label={title}
      style={slot("root", styles.panel, style)}
    >
      <View style={slot("header", styles.header)}>
        <View style={styles.headerRow}>
          <View style={styles.headerText}>
            <Heading level={2} variant="section" style={slot("title")}>
              {title}
            </Heading>
            {description && (
              <Text
                variant="label"
                tone="muted"
                style={slot("description", styles.description)}
              >
                {description}
              </Text>
            )}
          </View>
          {headerSlot && (
            <View
              style={slot("headerSlot", styles.headerSlot)}
              testID="chat-header-slot"
            >
              {headerSlot}
            </View>
          )}
        </View>
      </View>
      {content}
    </View>
  );
};

const ChatContent = ({
  chat,
  suggestions,
  placeholder,
  safeArea,
  isOverlay,
  renderMessageContent,
  contextSlot,
  composerExtras,
  renderComposer,
  renderActionCard,
  onEditAction,
  onAskAgainAction,
  canStop,
  maxLength,
  slot,
}: {
  chat: AiChat;
  suggestions: readonly string[];
  placeholder: string;
  safeArea: boolean;
  /** Lines the content up with the drawer's own header. */
  isOverlay: boolean;
  renderMessageContent?: (message: AiChatMessage) => ReactNode;
  contextSlot?: ReactNode;
  composerExtras?: ReactNode;
  renderComposer?: (props: AiChatComposerRenderProps) => ReactNode;
  renderActionCard?: (props: AiChatActionRenderProps) => ReactNode;
  onEditAction?: (action: AiAction) => void;
  onAskAgainAction?: (action: AiAction) => void;
  /** Offers a Stop button while a reply comes in. */
  canStop: boolean;
  maxLength?: number;
  slot: SlotResolver<"AiChatPanel">;
}) => {
  const styles = useStyles();
  const { touch } = useResponsive();
  const listRef = useRef<ScrollViewInstance>(null);
  // Follow new messages, unless someone scrolled up to read.
  const followsEnd = useRef(true);
  const lastOffset = useRef(0);
  const send = (text?: string) => {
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
  return (
    <View style={styles.fill}>
      {contextSlot && (
        <View
          style={slot("context", [
            styles.context,
            isOverlay && styles.contextOverlay,
          ])}
          testID="chat-context-slot"
        >
          {contextSlot}
        </View>
      )}
      <ScrollView
        {...keyboardScrollProps}
        ref={listRef}
        style={styles.fill}
        contentContainerStyle={slot("messages", [
          styles.messages,
          isOverlay && styles.messagesOverlay,
        ])}
        scrollEventThrottle={100}
        onScroll={({
          nativeEvent: { contentOffset, contentSize, layoutMeasurement },
        }) => {
          followsEnd.current = shouldFollowEnd({
            follows: followsEnd.current,
            lastOffset: lastOffset.current,
            offset: contentOffset.y,
            viewHeight: layoutMeasurement.height,
            contentHeight: contentSize.height,
          });
          lastOffset.current = contentOffset.y;
        }}
        onContentSizeChange={() => {
          if (followsEnd.current)
            listRef.current?.scrollToEnd({ animated: false });
        }}
      >
        <View role="log" aria-label="Conversation" style={styles.log}>
          {chat.messages.map((message) => (
            <Presence
              key={message.id}
              visible
              animateOnMount={wasShown.current}
              from={{ opacity: 0, translateY: motion.distance.slide }}
            >
              <ChatMessage
                message={message}
                chat={chat}
                renderMessageContent={renderMessageContent}
                renderActionCard={renderActionCard}
                onEditAction={onEditAction}
                onAskAgainAction={onAskAgainAction}
                slot={slot}
              />
            </Presence>
          ))}
        </View>
        <Collapsible open={isThinking} gap={gap} unmountOnCollapse>
          {isThinking && (
            <Text variant="label" tone="subtle" role="status">
              Thinking…
            </Text>
          )}
        </Collapsible>
        <Collapsible open={Boolean(chat.error)} gap={gap} unmountOnCollapse>
          {chat.error && (
            <Banner
              tone="danger"
              title={chat.error}
              action={
                <Button
                  size="sm"
                  variant="outline"
                  onPress={() => {
                    followsEnd.current = true;
                    void chat.retry();
                  }}
                  testID="chat-retry"
                >
                  Try again
                </Button>
              }
            />
          )}
        </Collapsible>
        {isEmpty && suggestions.length > 0 && (
          <View
            role="group"
            aria-label="Suggestions"
            style={slot("suggestions", styles.suggestions)}
          >
            {suggestions.map((suggestion) => (
              <SuggestionChip
                key={suggestion}
                label={suggestion}
                slot={slot}
                onPress={() => send(suggestion)}
              />
            ))}
          </View>
        )}
      </ScrollView>
      <KeyboardStickyFooter
        safeArea={safeArea}
        style={slot("composer", isOverlay && styles.composerOverlay)}
      >
        {renderComposer ? (
          renderComposer({
            draft: chat.draft,
            setDraft: chat.setDraft,
            send,
            canSend: chat.canSend,
            isStreaming: chat.isStreaming,
            placeholder,
            extras: composerExtras,
            maxLength,
            stop: canStop ? chat.stop : undefined,
          })
        ) : (
          <View style={styles.composerStack}>
            <View style={styles.composerRow}>
              <TextArea
                aria-label="Message"
                placeholder={placeholder}
                value={chat.draft}
                onChangeText={chat.setDraft}
                rows={2}
                maxLength={maxLength}
                style={styles.composerInput}
                testID="chat-input"
                onKeyPress={(event) => {
                  // Phones send with the button, so Return can add a line.
                  if (touch || !isSendKey(event)) return;
                  event.preventDefault();
                  if (chat.canSend) send();
                }}
              />
              {canStop && chat.isStreaming ? (
                <IconButton
                  icon={Square}
                  variant="outline"
                  aria-label="Stop the reply"
                  onPress={chat.stop}
                  testID="chat-stop"
                />
              ) : (
                <IconButton
                  icon={SendHorizontal}
                  variant="primary"
                  aria-label="Send message"
                  onPress={() => send()}
                  disabled={!chat.canSend}
                  testID="chat-send"
                />
              )}
            </View>
            {maxLength !== undefined &&
              chat.draft.length >= maxLength * showsCountFrom && (
                <Text
                  variant="caption"
                  tone={chat.draft.length > maxLength ? "danger" : "muted"}
                  style={slot("characterCount")}
                  testID="chat-character-count"
                >
                  {`${chat.draft.length} of ${maxLength} characters`}
                </Text>
              )}
            {composerExtras && (
              <View
                style={slot("composerExtras", styles.composerExtras)}
                testID="chat-composer-extras"
              >
                {composerExtras}
              </View>
            )}
          </View>
        )}
      </KeyboardStickyFooter>
    </View>
  );
};

/** The part of `maxLength` from where the count helps someone finish. */
const showsCountFrom = 0.8;

const statusWords: Record<AiChatMessageStatus, string | undefined> = {
  streaming: "Writing…",
  complete: undefined,
  failed: "Failed",
  stopped: "Stopped",
  partial: "Incomplete",
};

const MessageStatus = ({
  message: { status = "complete", statusNote },
  slot,
}: {
  message: AiChatMessage;
  slot: SlotResolver<"AiChatPanel">;
}) => {
  const words = [statusWords[status], statusNote].filter(Boolean).join(" · ");
  if (words === "") return null;
  return (
    <Text
      variant="caption"
      role="status"
      tone={
        status === "failed"
          ? "danger"
          : status === "partial"
            ? "warning"
            : "muted"
      }
      style={slot("messageStatus")}
      testID={`message-status-${status}`}
    >
      {words}
    </Text>
  );
};

const ChatMessage = ({
  message,
  chat,
  renderMessageContent,
  renderActionCard,
  onEditAction,
  onAskAgainAction,
  slot,
}: {
  message: AiChatMessage;
  chat: AiChat;
  renderMessageContent?: (message: AiChatMessage) => ReactNode;
  renderActionCard?: (props: AiChatActionRenderProps) => ReactNode;
  onEditAction?: (action: AiAction) => void;
  onAskAgainAction?: (action: AiAction) => void;
  slot: SlotResolver<"AiChatPanel">;
}) => {
  const styles = useStyles();
  const { role, text, toolCalls = [], actions = [] } = message;
  const customContent = renderMessageContent?.(message);
  const hasEnded =
    message.status !== undefined && message.status !== "streaming";
  if (role === "user")
    return (
      <View
        aria-label={`You said: ${text ?? ""}`}
        style={slot("userMessage", styles.userMessage)}
      >
        {customContent !== undefined ? (
          customContent
        ) : (
          <Text style={slot("userText", styles.messageText)}>{text}</Text>
        )}
        <MessageStatus message={message} slot={slot} />
      </View>
    );
  return (
    <View style={slot("assistantMessage", styles.assistantMessage)}>
      {toolCalls.length > 0 && (
        <View style={styles.toolCalls}>
          {toolCalls.map((toolCall) => (
            <ToolCallPill
              key={toolCall.id}
              toolCall={toolCall}
              hasEnded={hasEnded}
              slot={slot}
            />
          ))}
        </View>
      )}
      {customContent !== undefined
        ? customContent
        : text && (
            <Text selectable style={slot("assistantText", styles.messageText)}>
              {text}
            </Text>
          )}
      <MessageStatus message={message} slot={slot} />
      {actions.map((action) => {
        const handleApprove = async (
          target: AiAction,
          approval: { acknowledged: boolean },
        ) => {
          // The card keeps its tick for a retry when this throws.
          if (!(await chat.approveAction(target.id, approval)))
            throw new Error("The action did not run.");
        };
        const handleReject = async (target: AiAction) => {
          await chat.rejectAction(target.id);
        };
        const handleEdit = onEditAction
          ? () => onEditAction(action)
          : undefined;
        const defaultCard = (
          <HitlActionCard
            key={action.id}
            action={action}
            collapseDetails
            onApprove={handleApprove}
            onReject={handleReject}
            onEdit={handleEdit}
            onAskAgain={onAskAgainAction}
          />
        );
        return renderActionCard ? (
          <Fragment key={action.id}>
            {renderActionCard({
              action,
              message,
              onApprove: handleApprove,
              onReject: handleReject,
              onEdit: handleEdit,
              defaultCard,
            })}
          </Fragment>
        ) : (
          defaultCard
        );
      })}
    </View>
  );
};

const toolCallWords = {
  running: "in progress",
  done: "done",
  error: "failed",
} as const;

const ToolCallPill = ({
  toolCall: { label, status },
  hasEnded,
  slot,
}: {
  toolCall: AiToolCall;
  /** The message ended, so nothing in it can still be running. */
  hasEnded: boolean;
  slot: SlotResolver<"AiChatPanel">;
}) => {
  const { colors } = useTheme();
  const styles = useStyles();
  const failed = status === "error";
  const wasCutOff = status === "running" && hasEnded;
  return (
    <View
      role="status"
      aria-label={`${label} ${wasCutOff ? "stopped" : toolCallWords[status]}`}
      testID={`tool-call-${status}`}
      style={slot("toolCall", [
        styles.toolCall,
        failed && { backgroundColor: colors.dangerSoft },
      ])}
    >
      {wasCutOff ? (
        <Square size={12} color={colors.textMuted} strokeWidth={2} />
      ) : status === "running" ? (
        <ActivityIndicator size={12} color={colors.textMuted} />
      ) : failed ? (
        <CircleAlert size={14} color={colors.dangerText} strokeWidth={2} />
      ) : (
        <Check size={14} color={colors.successText} strokeWidth={2.5} />
      )}
      <Text
        variant="caption"
        tone={failed ? "danger" : "muted"}
        style={slot("toolCallLabel", styles.toolCallLabel)}
      >
        {label}
      </Text>
    </View>
  );
};

const SuggestionChip = ({
  label,
  slot,
  onPress,
}: {
  label: string;
  slot: SlotResolver<"AiChatPanel">;
  onPress: () => void;
}) => {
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
  return (
    <Pressable
      {...interactionProps}
      role="button"
      aria-label={label}
      onPress={onPress}
      style={frame}
      testID="chat-suggestion"
    >
      <Text variant="label">{label}</Text>
    </Pressable>
  );
};

const useStyles = createThemedStyles(
  ({ borders, colors, density, radii, spacing, typography }) => {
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
  },
);
