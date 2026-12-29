import { useEffect, useEffectEvent, useRef, useState } from "react";
import { Platform } from "react-native";
import {
  createFileId,
  describeLeftOut,
  isAccepted,
  isImage,
  isInFlight,
  type FileFieldItem,
  type PickedFile,
  type PickFilesRequest,
} from "../components/fileFieldModel";
import { describeError } from "./useLatestState";

export type UseFileFieldOptions<Uploaded, Read> = {
  value: readonly FileFieldItem<Uploaded, Read>[];
  /** Also runs as each file moves on, such as from uploading to ready. */
  onValueChange: (value: readonly FileFieldItem<Uploaded, Read>[]) => void;
  /** Stores one file. Pass `signal` to `fetch`, so a removed file stops. */
  upload: (
    file: PickedFile,
    context: { signal: AbortSignal },
  ) => Promise<Uploaded>;
  /** Reads a stored file with AI. When it fails, the file stays. */
  read?: (
    uploaded: Uploaded,
    context: { file: PickedFile; signal: AbortSignal },
  ) => Promise<Read>;
  /**
   * Opens your own picker, such as `expo-document-picker`. A phone needs one. Null
   * or an empty list means nobody picked anything. The `assets` of that module fit
   * as they are.
   */
  onPickFiles?: (
    request: PickFilesRequest,
  ) => Promise<readonly PickedFile[] | null>;
  /** True while any file uploads or is being read. Hold back the form on it. */
  onBusy?: (isBusy: boolean) => void;
  /** Such as ".pdf,image/*". */
  accept?: string;
  /** Without it, a new file replaces the old one. */
  multiple?: boolean;
  maxFiles?: number;
  disabled?: boolean;
};

const canUseObjectUrls = () =>
  Platform.OS === "web" &&
  typeof URL !== "undefined" &&
  typeof URL.createObjectURL === "function" &&
  typeof URL.revokeObjectURL === "function";

/**
 * Files that upload as soon as they are picked, and then get read by AI if you
 * want. An answer that arrives late, for a file since removed, replaced or tried
 * again, is dropped.
 */
export const useFileField = <Uploaded, Read = never>({
  value,
  onValueChange,
  upload,
  read,
  onPickFiles,
  onBusy,
  accept,
  multiple = false,
  maxFiles = multiple ? Infinity : 1,
  disabled = false,
}: UseFileFieldOptions<Uploaded, Read>) => {
  type Item = FileFieldItem<Uploaded, Read>;
  const [notice, setNotice] = useState<string | null>(null);
  const [isPicking, setPicking] = useState(false);
  const picking = useRef(false);
  const isMounted = useRef(true);
  /** The newest attempt for each file. Any other attempt is out of date. */
  const attempts = useRef(new Map<string, AbortController>());

  // Two files can finish before the next render. Both must count.
  const latest = useRef({ value, onValueChange });
  useEffect(() => {
    latest.current = { value, onValueChange };
  });
  const commit = (next: readonly Item[]) => {
    latest.current = { ...latest.current, value: next };
    latest.current.onValueChange(next);
  };
  const patch = (id: string, changes: Partial<Item>) =>
    commit(
      latest.current.value.map((item) =>
        item.id === id ? { ...item, ...changes } : item,
      ),
    );

  const stop = (id: string) => {
    attempts.current.get(id)?.abort();
    attempts.current.delete(id);
  };
  const begin = (id: string) => {
    stop(id);
    const attempt = new AbortController();
    attempts.current.set(id, attempt);
    return {
      signal: attempt.signal,
      isLatest: () =>
        attempts.current.get(id) === attempt &&
        latest.current.value.some((item) => item.id === id),
    };
  };
  type Attempt = ReturnType<typeof begin>;

  const runRead = async (
    id: string,
    file: PickedFile,
    uploaded: Uploaded,
    { signal, isLatest }: Attempt,
  ) => {
    if (!read) return;
    try {
      const result = await read(uploaded, { file, signal });
      if (isLatest()) patch(id, { status: "ready", read: result });
    } catch (reason) {
      if (isLatest())
        patch(id, {
          status: "readFailed",
          error: describeError(reason, "The AI could not read this file."),
        });
    }
  };
  const runUpload = async (id: string, file: PickedFile) => {
    const attempt = begin(id);
    const { signal, isLatest } = attempt;
    let uploaded: Uploaded;
    try {
      uploaded = await upload(file, { signal });
    } catch (reason) {
      if (isLatest())
        patch(id, {
          status: "uploadFailed",
          error: describeError(reason, "The file did not upload."),
        });
      return;
    }
    if (!isLatest()) return;
    patch(id, { status: read ? "reading" : "uploaded", uploaded });
    await runRead(id, file, uploaded, attempt);
  };

  const addFiles = (files: readonly PickedFile[]) => {
    if (disabled || files.length === 0 || !isMounted.current) return;
    const accepted = files.filter((file) => isAccepted(file, accept));
    const kept = multiple ? latest.current.value : [];
    const room = Math.max(0, (multiple ? maxFiles : 1) - kept.length);
    const added = accepted.slice(0, room).map((source) => ({
      id: createFileId(),
      name: source.name,
      size: source.size,
      mimeType: source.mimeType,
      status: "uploading" as const,
      source,
    }));
    setNotice(
      describeLeftOut(
        files.length - accepted.length,
        accepted.length - added.length,
        multiple ? maxFiles : 1,
      ),
    );
    if (added.length === 0) return;
    if (!multiple) latest.current.value.forEach(({ id }) => stop(id));
    commit([...kept, ...added]);
    for (const { id, source } of added) void runUpload(id, source);
  };

  const find = (id: string) =>
    latest.current.value.find((item) => item.id === id);

  // Files the owner took out, such as after a reset, stop too.
  const syncAttempts = useEffectEvent(() => {
    const ids = new Set(value.map(({ id }) => id));
    for (const id of [...attempts.current.keys()]) if (!ids.has(id)) stop(id);
  });
  useEffect(() => syncAttempts(), [value]);

  // A form that was closed mid-upload comes back with work nobody is doing.
  const failInterrupted = useEffectEvent(() => {
    const isLost = (item: Item) =>
      isInFlight(item) && !attempts.current.has(item.id);
    if (!value.some(isLost)) return;
    commit(
      value.map((item) =>
        isLost(item)
          ? {
              ...item,
              status: item.status === "reading" ? "readFailed" : "uploadFailed",
              error: "This was interrupted. Try again.",
            }
          : item,
      ),
    );
  });
  useEffect(() => {
    const running = attempts.current;
    isMounted.current = true;
    failInterrupted();
    return () => {
      isMounted.current = false;
      running.forEach((attempt) => attempt.abort());
      running.clear();
    };
  }, []);

  const isBusy = value.some(isInFlight);
  const reportBusy = useEffectEvent((busy: boolean) => onBusy?.(busy));
  useEffect(() => {
    if (!isBusy) return;
    reportBusy(true);
    // Also when the field goes away, so its form is not locked for good.
    return () => reportBusy(false);
  }, [isBusy]);

  const previews = usePreviews(value);
  return {
    items: value,
    isBusy,
    /** Why some files were left out. */
    notice,
    dismissNotice: () => setNotice(null),
    /** Room for another file. A single file can always be replaced. */
    canAdd: !disabled && (!multiple || value.length < maxFiles),
    /** Starts uploading files you got yourself, such as from a drop. */
    addFiles,
    isPicking,
    /** Opens `onPickFiles`. */
    pickFiles: async (): Promise<void> => {
      if (!onPickFiles || disabled || picking.current) return;
      picking.current = true;
      setPicking(true);
      setNotice(null);
      try {
        const room = multiple ? maxFiles - latest.current.value.length : 1;
        addFiles((await onPickFiles({ accept, multiple, room })) ?? []);
      } catch (reason) {
        setNotice(describeError(reason, "The files could not be opened."));
      } finally {
        picking.current = false;
        setPicking(false);
      }
    },
    removeFile: (id: string) => {
      if (disabled) return;
      stop(id);
      setNotice(null);
      commit(latest.current.value.filter((item) => item.id !== id));
    },
    retryUpload: (id: string) => {
      const item = find(id);
      if (disabled || item?.status !== "uploadFailed" || !item.source) return;
      patch(id, { status: "uploading", error: undefined });
      void runUpload(id, item.source);
    },
    /** Reads the stored file again. It is not uploaded twice. */
    retryRead: (id: string) => {
      const item = find(id);
      if (
        disabled ||
        !read ||
        item?.status !== "readFailed" ||
        !("uploaded" in item)
      )
        return;
      patch(id, { status: "reading", error: undefined });
      const { name, size, mimeType, source } = item;
      // An `upload` that returns nothing still leaves the key.
      const uploaded = item.uploaded as Uploaded;
      const file = source ?? { name, size, mimeType };
      void runRead(id, file, uploaded, begin(id));
    },
    /** A picture to show for an image, or null. */
    getPreviewUrl: (id: string): string | null =>
      previews[id] ?? value.find((item) => item.id === id)?.source?.uri ?? null,
  };
};

/** Browser addresses for picked images. Each is given back when it is done. */
const usePreviews = (items: readonly FileFieldItem<unknown, unknown>[]) => {
  const urls = useRef(new Map<string, string>());
  const [previews, setPreviews] = useState<Readonly<Record<string, string>>>(
    {},
  );
  useEffect(() => {
    if (!canUseObjectUrls()) return;
    const known = urls.current;
    const wanted = new Map(
      items.flatMap(({ id, source }) =>
        source?.file && isImage(source) ? [[id, source.file] as const] : [],
      ),
    );
    let changed = false;
    for (const [id, url] of [...known])
      if (!wanted.has(id)) {
        URL.revokeObjectURL(url);
        known.delete(id);
        changed = true;
      }
    for (const [id, file] of wanted)
      if (!known.has(id)) {
        known.set(id, URL.createObjectURL(file));
        changed = true;
      }
    if (changed) setPreviews(Object.fromEntries(known));
  }, [items]);
  useEffect(() => {
    const known = urls.current;
    return () => {
      if (canUseObjectUrls()) known.forEach((url) => URL.revokeObjectURL(url));
      known.clear();
    };
  }, []);
  return previews;
};

export type FileFieldState<Uploaded = unknown, Read = never> = ReturnType<
  typeof useFileField<Uploaded, Read>
>;
