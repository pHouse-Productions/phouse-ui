"use client";
import { BOUND_ENTITY_SYMBOL, } from "./types.js";
/**
 * Attaches React UI escape hatches (levels (a)–(c)) to a pure entity contract
 * without modifying the contract itself. Infers `Viewer`, `Ref`, `Row`,
 * `Create`, and `Update` directly from `entity` with zero casts.
 */
export const bindEntityUi = (entity, bindings = {}) => Object.freeze({
    [BOUND_ENTITY_SYMBOL]: true,
    entity: entity,
    bindings,
});
export const isBoundEntityUi = (entry) => typeof entry === "object" &&
    entry !== null &&
    BOUND_ENTITY_SYMBOL in entry &&
    entry[BOUND_ENTITY_SYMBOL] === true;
export const normalizeEntityEntry = (entry) => isBoundEntityUi(entry)
    ? entry
    : {
        [BOUND_ENTITY_SYMBOL]: true,
        entity: entry,
        bindings: {},
    };
