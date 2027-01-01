import type { EntityCreateOf, EntityLike, EntityRefOf, EntityRowOf, EntityUpdateOf, EntityViewerOf } from "./core/index.js";
import { type BoundEntityUi, type EntityRegistryEntry, type EntityUiBindings } from "./types.js";
/**
 * Attaches React UI escape hatches (levels (a)–(c)) to a pure entity contract
 * without modifying the contract itself. Infers `Viewer`, `Ref`, `Row`,
 * `Create`, and `Update` directly from `entity` with zero casts.
 */
export declare const bindEntityUi: <E extends EntityLike<any, any, any, any, any, any>>(entity: E, bindings?: EntityUiBindings<EntityViewerOf<E>, EntityRowOf<E>, EntityCreateOf<E>, EntityUpdateOf<E>>) => BoundEntityUi<EntityViewerOf<E>, EntityRefOf<E>, EntityRowOf<E>, EntityCreateOf<E>, EntityUpdateOf<E>>;
export declare const isBoundEntityUi: <Viewer, Ref extends string>(entry: EntityRegistryEntry<Viewer, Ref>) => entry is BoundEntityUi<Viewer, Ref, any, any, any, any>;
export declare const normalizeEntityEntry: <Viewer, Ref extends string>(entry: EntityRegistryEntry<Viewer, Ref>) => BoundEntityUi<Viewer, Ref, any, any, any, any>;
