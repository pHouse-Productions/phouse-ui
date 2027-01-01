import { type Lookup } from "./core/index.js";
import type { RecordAdapter, RecordEngine } from "./types.js";
/**
 * Creates a typed set of record-navigation components and hooks backed by an app adapter.
 * Keeps viewer, ref names, lookup helpers, queries, and routing cleanly owned by the app.
 */
export declare const createRecordEngine: <Viewer, Ref extends string, L extends Lookup<Ref> = Lookup<Ref>>(adapter: RecordAdapter<Viewer, Ref, L>) => RecordEngine<Ref>;
