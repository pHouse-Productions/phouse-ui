import type {
  EntityCreateOf,
  EntityLike,
  EntityRefOf,
  EntityRowOf,
  EntityUpdateOf,
  EntityViewerOf,
} from "./core";
import {
  BOUND_ENTITY_SYMBOL,
  type BoundEntityUi,
  type EntityRegistryEntry,
  type EntityUiBindings,
} from "./types";

/**
 * Attaches React UI escape hatches (levels (a)–(c)) to a pure entity contract
 * without modifying the contract itself. Infers `Viewer`, `Ref`, `Row`,
 * `Create`, and `Update` directly from `entity` with zero casts.
 */
export const bindEntityUi = <
  E extends EntityLike<any, any, any, any, any, any>,
>(
  entity: E,
  bindings: EntityUiBindings<
    EntityViewerOf<E>,
    EntityRowOf<E>,
    EntityCreateOf<E>,
    EntityUpdateOf<E>
  > = {},
): BoundEntityUi<
  EntityViewerOf<E>,
  EntityRefOf<E>,
  EntityRowOf<E>,
  EntityCreateOf<E>,
  EntityUpdateOf<E>
> =>
  Object.freeze({
    [BOUND_ENTITY_SYMBOL]: true as const,
    entity: entity as EntityLike<
      EntityViewerOf<E>,
      EntityRefOf<E>,
      EntityRowOf<E>,
      EntityCreateOf<E>,
      EntityUpdateOf<E>
    >,
    bindings,
  });

export const isBoundEntityUi = <Viewer, Ref extends string>(
  entry: EntityRegistryEntry<Viewer, Ref>,
): entry is BoundEntityUi<Viewer, Ref, any, any, any, any> =>
  typeof entry === "object" &&
  entry !== null &&
  BOUND_ENTITY_SYMBOL in entry &&
  entry[BOUND_ENTITY_SYMBOL] === true;

export const normalizeEntityEntry = <Viewer, Ref extends string>(
  entry: EntityRegistryEntry<Viewer, Ref>,
): BoundEntityUi<Viewer, Ref, any, any, any, any> =>
  isBoundEntityUi(entry)
    ? entry
    : {
        [BOUND_ENTITY_SYMBOL]: true,
        entity: entry,
        bindings: {},
      };
