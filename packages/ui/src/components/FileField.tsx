import CircleAlert from "lucide-react-native/icons/circle-alert";
import FileText from "lucide-react-native/icons/file-text";
import Upload from "lucide-react-native/icons/upload";
import X from "lucide-react-native/icons/x";
import {
  createElement,
  useId,
  useRef,
  useState,
  type ChangeEvent,
  type RefObject,
} from "react";
import {
  ActivityIndicator,
  Image,
  Platform,
  Pressable,
  View,
  type ViewInstance,
} from "react-native";
import {
  useFileField,
  type FileFieldState,
  type UseFileFieldOptions,
} from "../hooks/useFileField";
import { useLeavingItems } from "../platform/useLeavingItems";
import { useDomEvent } from "../platform/useDomEvent";
import { useFocusRing, useInteraction } from "../platform/useInteraction";
import { webProps } from "../platform/web";
import { useSlots, type SlotProps, type SlotResolver } from "../theme/slots";
import { createThemedStyles, useTheme } from "../theme/ThemeProvider";
import { getDensityScale } from "../tokens/density";
import { textSize } from "../tokens/scales";
import { Button } from "./Button";
import { Collapsible } from "./Collapsible";
import { Field } from "./Field";
import {
  formatFileSize,
  isInFlight,
  type FileFieldItem,
  type PickedFile,
} from "./fileFieldModel";
import { IconButton } from "./IconButton";
import { SlotIcon } from "./SlotIcon";
import { Presence } from "./Presence";
import { Text } from "./Text";

export type FileFieldProps<Uploaded, Read> = UseFileFieldOptions<
  Uploaded,
  Read
> &
  SlotProps<"FileField"> & {
    label?: string;
    /** What people may add, such as "PDF or photo, up to 10 MB". */
    description?: string;
    /** A validation message, such as "Add the signed quote". */
    error?: string;
    required?: boolean;
    testID?: string;
  };

/** What the browser hands over, in the shape a phone's picker uses. */
const toPickedFiles = (files: FileList | null | undefined): PickedFile[] =>
  Array.from(files ?? [], (file) => ({
    name: file.name,
    size: file.size,
    mimeType: file.type || undefined,
    file,
  }));

/**
 * Drop files or press to pick them. Each one uploads right away, and gets read by
 * AI when you pass `read`.
 */
export const FileField = <Uploaded, Read = never>({
  label,
  description,
  error,
  required,
  testID = "file-field",
  styles: slotStyles,
  style,
  ...options
}: FileFieldProps<Uploaded, Read>) => {
  const styles = useStyles();
  const slot = useSlots("FileField", slotStyles);
  const messageId = useId();
  const field = useFileField(options);
  const rows = useLeavingItems(field.items);
  return (
    <Field
      label={label}
      required={required}
      error={error ?? field.notice ?? undefined}
      messageId={messageId}
      slots={{
        root: slot("root", undefined, style),
        label: slot("label"),
        message: slot("message"),
      }}
    >
      <Dropzone
        field={field}
        name={label ?? "Files"}
        description={description}
        accept={options.accept}
        multiple={options.multiple ?? false}
        hasOwnPicker={options.onPickFiles !== undefined}
        disabled={options.disabled ?? false}
        messageId={error || field.notice ? messageId : undefined}
        invalid={Boolean(error)}
        slot={slot}
        testID={testID}
      />
      {rows.items.length > 0 && (
        <View role="list" style={slot("list", styles.list)}>
          {rows.items.map(({ item, isLeaving, isNew }) => (
            <Collapsible
              key={item.id}
              open={!isLeaving}
              animateOnMount={isNew}
              onSettled={(open) => {
                if (!open) rows.remove(item.id);
              }}
            >
              <FileRow
                item={item}
                field={field}
                readsFiles={options.read !== undefined}
                disabled={options.disabled ?? false}
                slot={slot}
              />
            </Collapsible>
          ))}
        </View>
      )}
    </Field>
  );
};

/** Files over the box. Only a browser can drop them. */
const useFileDrop = (
  ref: RefObject<ViewInstance | null>,
  {
    canDrop,
    onDrop,
  }: { canDrop: boolean; onDrop: (files: PickedFile[]) => void },
) => {
  const [isOver, setOver] = useState(false);
  // Every child the pointer crosses sends its own enter and leave.
  const depth = useRef(0);
  const hasFiles = ({ dataTransfer }: DragEvent) =>
    dataTransfer !== null && Array.from(dataTransfer.types).includes("Files");
  useDomEvent(ref, "dragenter", (event) => {
    if (!hasFiles(event)) return;
    event.preventDefault();
    depth.current += 1;
    setOver(canDrop);
  });
  useDomEvent(ref, "dragover", (event) => {
    if (!hasFiles(event)) return;
    // Without this the browser opens the file and leaves the page.
    event.preventDefault();
    if (event.dataTransfer)
      event.dataTransfer.dropEffect = canDrop ? "copy" : "none";
  });
  useDomEvent(ref, "dragleave", (event) => {
    if (!hasFiles(event)) return;
    depth.current = Math.max(0, depth.current - 1);
    if (depth.current === 0) setOver(false);
  });
  useDomEvent(ref, "drop", (event) => {
    if (!hasFiles(event)) return;
    event.preventDefault();
    depth.current = 0;
    setOver(false);
    if (canDrop) onDrop(toPickedFiles(event.dataTransfer?.files));
  });
  return isOver && canDrop;
};

const Dropzone = <Uploaded, Read>({
  field,
  name,
  description,
  accept,
  multiple,
  hasOwnPicker,
  disabled,
  invalid,
  messageId,
  slot,
  testID,
}: {
  field: FileFieldState<Uploaded, Read>;
  name: string;
  description: string | undefined;
  accept: string | undefined;
  multiple: boolean;
  hasOwnPicker: boolean;
  disabled: boolean;
  invalid: boolean;
  messageId: string | undefined;
  slot: SlotResolver<"FileField">;
  testID: string;
}) => {
  const { colors } = useTheme();
  const styles = useStyles();
  const zone = useRef<ViewInstance>(null);
  const input = useRef<HTMLInputElement>(null);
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
  return (
    <View ref={zone}>
      {usesInput &&
        createElement("input", {
          ref: input,
          type: "file",
          accept,
          multiple,
          hidden: true,
          tabIndex: -1,
          "aria-hidden": true,
          "data-testid": `${testID}-input`,
          onChange: ({ currentTarget }: ChangeEvent<HTMLInputElement>) => {
            const files = toPickedFiles(currentTarget.files);
            // So the same file can be picked again after it was removed.
            currentTarget.value = "";
            field.addFiles(files);
          },
        })}
      <Pressable
        {...interactionProps}
        {...webProps({ "aria-describedby": messageId })}
        role="button"
        aria-label={`${name}: ${prompt}`}
        aria-busy={field.isPicking}
        accessibilityHint={description}
        disabled={!canPick || field.isPicking}
        onPress={() => {
          if (usesInput) input.current?.click();
          else void field.pickFiles();
        }}
        testID={testID}
        style={slot(
          [
            "dropzone",
            isOver && "dropzoneActive",
            invalid && "dropzoneInvalid",
            !canPick && "dropzoneDisabled",
          ],
          [
            styles.dropzone,
            hovered && canPick && styles.dropzoneHovered,
            invalid && styles.dropzoneInvalid,
            isOver && styles.dropzoneActive,
            !canPick && styles.dropzoneDisabled,
            focusRing,
          ],
        )}
      >
        <SlotIcon
          icon={Upload}
          size={20}
          color={isOver ? colors.accentText : colors.textMuted}
          style={slot("icon")}
        />
        <View style={styles.promptText}>
          <Text
            variant="label"
            align="center"
            tone={canPick ? "default" : "subtle"}
            style={slot("prompt")}
          >
            {prompt}
          </Text>
          {description && (
            <Text
              variant="caption"
              align="center"
              tone={canPick ? "muted" : "subtle"}
              style={slot("description")}
            >
              {description}
            </Text>
          )}
        </View>
      </Pressable>
    </View>
  );
};

const describeStatus = (
  { status, error }: Pick<FileFieldItem, "status" | "error">,
  readsFiles: boolean,
): string => {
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

const FileRow = <Uploaded, Read>({
  item,
  field,
  readsFiles,
  disabled,
  slot,
}: {
  item: FileFieldItem<Uploaded, Read>;
  field: FileFieldState<Uploaded, Read>;
  readsFiles: boolean;
  disabled: boolean;
  slot: SlotResolver<"FileField">;
}) => {
  const { colors } = useTheme();
  const styles = useStyles();
  const { id, name, size, status } = item;
  const uploadFailed = status === "uploadFailed";
  const readFailed = status === "readFailed";
  const picture = field.getPreviewUrl(id);
  const isPicture = picture !== null && item.mimeType?.startsWith("image/");
  return (
    <View
      role="listitem"
      testID={`file-${status}`}
      style={slot(["item", uploadFailed && "itemFailed"], styles.item)}
    >
      <View style={styles.itemMain}>
        <View style={slot("preview", styles.preview)}>
          {isPicture ? (
            <Image
              source={{ uri: picture }}
              accessibilityIgnoresInvertColors
              alt=""
              style={styles.picture}
            />
          ) : uploadFailed ? (
            <CircleAlert size={18} color={colors.dangerText} strokeWidth={2} />
          ) : (
            <FileText size={18} color={colors.textMuted} strokeWidth={2} />
          )}
        </View>
        <View style={styles.itemText}>
          <Text numberOfLines={1} style={slot("itemName", styles.itemName)}>
            {name}
          </Text>
          <View style={styles.statusLine}>
            {isInFlight(item) && (
              <ActivityIndicator size={12} color={colors.textMuted} />
            )}
            <Text
              variant="caption"
              tone={uploadFailed ? "danger" : readFailed ? "warning" : "muted"}
              role={uploadFailed || readFailed ? "alert" : "status"}
              style={slot("itemStatus", styles.itemStatus)}
            >
              {[
                size !== undefined && formatFileSize(size),
                describeStatus(item, readsFiles),
              ]
                .filter(Boolean)
                .join(" · ")}
            </Text>
          </View>
        </View>
      </View>
      <View style={styles.itemActions}>
        {uploadFailed && item.source && (
          <Presence visible>
            <Button
              size="sm"
              variant="outline"
              aria-label={`Retry upload of ${name}`}
              onPress={() => field.retryUpload(id)}
              disabled={disabled}
              testID="retry-upload"
            >
              Retry upload
            </Button>
          </Presence>
        )}
        {readFailed && readsFiles && (
          <Presence visible>
            <Button
              size="sm"
              variant="outline"
              aria-label={`Retry reading ${name}`}
              onPress={() => field.retryRead(id)}
              disabled={disabled}
              testID="retry-read"
            >
              Retry read
            </Button>
          </Presence>
        )}
        <IconButton
          icon={X}
          size="sm"
          aria-label={`Remove ${name}`}
          onPress={() => field.removeFile(id)}
          disabled={disabled}
          testID="remove-file"
        />
      </View>
    </View>
  );
};

const useStyles = createThemedStyles(
  ({ borders, colors, density, radii, spacing, typography }) => {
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
  },
);
