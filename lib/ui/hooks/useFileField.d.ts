import { type FileFieldItem, type PickedFile, type PickFilesRequest } from "../components/fileFieldModel.js";
export type UseFileFieldOptions<Uploaded, Read> = {
    value: readonly FileFieldItem<Uploaded, Read>[];
    /** Also runs as each file moves on, such as from uploading to ready. */
    onValueChange: (value: readonly FileFieldItem<Uploaded, Read>[]) => void;
    /** Stores one file. Pass `signal` to `fetch`, so a removed file stops. */
    upload: (file: PickedFile, context: {
        signal: AbortSignal;
    }) => Promise<Uploaded>;
    /** Reads a stored file with AI. When it fails, the file stays. */
    read?: (uploaded: Uploaded, context: {
        file: PickedFile;
        signal: AbortSignal;
    }) => Promise<Read>;
    /**
     * Opens your own picker, such as `expo-document-picker`. A phone needs one. Null
     * or an empty list means nobody picked anything. The `assets` of that module fit
     * as they are.
     */
    onPickFiles?: (request: PickFilesRequest) => Promise<readonly PickedFile[] | null>;
    /** True while any file uploads or is being read. Hold back the form on it. */
    onBusy?: (isBusy: boolean) => void;
    /** Such as ".pdf,image/*". */
    accept?: string;
    /** Without it, a new file replaces the old one. */
    multiple?: boolean;
    maxFiles?: number;
    disabled?: boolean;
};
/**
 * Files that upload as soon as they are picked, and then get read by AI if you
 * want. An answer that arrives late, for a file since removed, replaced or tried
 * again, is dropped.
 */
export declare const useFileField: <Uploaded, Read = never>({ value, onValueChange, upload, read, onPickFiles, onBusy, accept, multiple, maxFiles, disabled, }: UseFileFieldOptions<Uploaded, Read>) => {
    items: readonly FileFieldItem<Uploaded, Read>[];
    isBusy: boolean;
    /** Why some files were left out. */
    notice: string | null;
    dismissNotice: () => void;
    /** Room for another file. A single file can always be replaced. */
    canAdd: boolean;
    /** Starts uploading files you got yourself, such as from a drop. */
    addFiles: (files: readonly PickedFile[]) => void;
    isPicking: boolean;
    /** Opens `onPickFiles`. */
    pickFiles: () => Promise<void>;
    removeFile: (id: string) => void;
    retryUpload: (id: string) => void;
    /** Reads the stored file again. It is not uploaded twice. */
    retryRead: (id: string) => void;
    /** A picture to show for an image, or null. */
    getPreviewUrl: (id: string) => string | null;
};
export type FileFieldState<Uploaded = unknown, Read = never> = ReturnType<typeof useFileField<Uploaded, Read>>;
