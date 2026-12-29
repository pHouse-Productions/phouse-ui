/** A file someone picked, in a browser or on a phone. */
export type PickedFile = {
    name: string;
    /** In bytes. */
    size?: number;
    /** Such as "application/pdf". */
    mimeType?: string;
    /** Where a phone keeps it. */
    uri?: string;
    /** The browser's own file. */
    file?: File;
};
/** What the field can take right now, for a picker of your own. */
export type PickFilesRequest = {
    /** The field's `accept`, such as ".pdf,image/*". */
    accept: string | undefined;
    multiple: boolean;
    /** How many more files fit. Infinity without a limit. */
    room: number;
};
export type FileFieldStatus = "uploading" | "uploadFailed"
/** Stored, with nothing left to do. */
 | "uploaded" | "reading"
/** Stored, but the AI could not read it. The file itself is fine. */
 | "readFailed"
/** Stored and read. */
 | "ready";
export type FileFieldItem<Uploaded = unknown, Read = never> = {
    id: string;
    name: string;
    size?: number;
    mimeType?: string;
    status: FileFieldStatus;
    /** What was picked. Missing for a file saved earlier. */
    source?: PickedFile;
    /** What `upload` returned. */
    uploaded?: Uploaded;
    /** What `read` returned. */
    read?: Read;
    error?: string;
};
export declare const isInFlight: ({ status, }: Pick<FileFieldItem, "status">) => boolean;
/**
 * Checks a file against an `accept` list, such as ".pdf,image/*". A file with
 * neither a type nor an ending passes, because a phone may not know either.
 */
export declare const isAccepted: ({ name, mimeType }: Pick<PickedFile, "name" | "mimeType">, accept: string | undefined) => boolean;
export declare const isImage: ({ mimeType }: Pick<PickedFile, "mimeType">) => boolean;
export declare const formatFileSize: (bytes: number) => string;
export declare const createFileId: () => string;
/** Why some of the picked files were left out, or null when all fit. */
export declare const describeLeftOut: (wrongType: number, tooMany: number, maxFiles: number) => string | null;
