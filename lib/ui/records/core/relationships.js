const emptyLookup = () => undefined;
const isPlainObject = (value) => typeof value === "object" && value !== null && !Array.isArray(value);
/** Converts a relationship or panel key to a kebab-case URL slug (e.g. `payStatements` -> `pay-statements`). */
export const relationshipSlug = (key) => key
    .replace(/([A-Z]+)([A-Z][a-z])/g, "$1-$2")
    .replace(/([a-z0-9])([A-Z])/g, "$1-$2")
    .replace(/_/g, "-")
    .toLowerCase();
/** Builds the canonical detail href for a record, encoding composite or special IDs safely. */
export const recordHref = (node, id, query = "") => `${node.path}/${encodeURIComponent(id)}${query}`;
/** Builds the canonical relationship or sub-view href for a parent record. */
export const relationshipHref = (node, id, rel) => `${node.path}/${encodeURIComponent(id)}/${relationshipSlug(rel)}`;
/**
 * Merges a child node's `defaultCriteria` with a relationship's locked `where`
 * filters so hub counts and child list pages always build identical criteria
 * and share one query cache key.
 */
export const relationshipCriteria = (child, where) => {
    const defaults = child.defaultCriteria;
    if (!defaults)
        return { ...where };
    const merged = { ...defaults, ...where };
    if (isPlainObject(defaults.where) && isPlainObject(where.where)) {
        merged.where = { ...defaults.where, ...where.where };
    }
    return merged;
};
/** Finds a relationship declaration by its kebab-case URL slug. */
export const relatedBySlug = (node, slug) => node.related?.find((spec) => relationshipSlug(spec.key) === slug);
/** Finds a panel declaration by its kebab-case URL slug and optional placement. */
export const panelBySlug = (node, slug, placement) => node.panels?.find((panel) => relationshipSlug(panel.key) === slug &&
    (placement === undefined || (panel.placement ?? "inline") === placement));
/**
 * Resolves one visible relationship scope for `row` by URL slug.
 * Returns `undefined` when the parent is hidden, the slug is unknown, or the
 * relationship is hidden from `viewer`.
 */
export const relationshipScope = (node, slug, row, viewer, nodeOf, lookup = emptyLookup) => {
    if (node.visible && !node.visible(row, viewer))
        return undefined;
    const spec = relatedBySlug(node, slug);
    if (!spec || (spec.visible && !spec.visible(row, viewer, lookup))) {
        return undefined;
    }
    const child = nodeOf(spec.to);
    if (!child)
        return undefined;
    const where = spec.where(row);
    return {
        spec,
        child,
        slug: relationshipSlug(spec.key),
        where,
        criteria: relationshipCriteria(child, where),
        fixed: spec.fixed ? spec.fixed(row) : {},
        initial: spec.initial?.(row),
        canCreate: spec.canCreate?.(row, viewer, lookup),
    };
};
/** Resolves all visible relationship scopes for `row`, preserving declaration order. */
export const visibleRelationships = (node, row, viewer, nodeOf, lookup = emptyLookup) => {
    if (node.visible && !node.visible(row, viewer))
        return [];
    const scopes = [];
    for (const spec of node.related ?? []) {
        if (spec.visible && !spec.visible(row, viewer, lookup))
            continue;
        const child = nodeOf(spec.to);
        if (!child)
            continue;
        const where = spec.where(row);
        scopes.push({
            spec,
            child,
            slug: relationshipSlug(spec.key),
            where,
            criteria: relationshipCriteria(child, where),
            fixed: spec.fixed ? spec.fixed(row) : {},
            initial: spec.initial?.(row),
            canCreate: spec.canCreate?.(row, viewer, lookup),
        });
    }
    return scopes;
};
/** Returns a record's visible panels for the given placement (`inline` or `page`). */
export const visiblePanels = (node, placement, row, viewer, lookup = emptyLookup) => {
    if (node.visible && !node.visible(row, viewer))
        return [];
    return (node.panels ?? []).filter((panel) => (panel.placement ?? "inline") === placement &&
        (!panel.visible || panel.visible(row, viewer, lookup)));
};
const groupInSections = (items, titleOf) => {
    const sections = new Map();
    for (const item of items) {
        const title = titleOf(item);
        const existing = sections.get(title);
        if (existing)
            existing.push(item);
        else
            sections.set(title, [item]);
    }
    return [...sections];
};
/** Groups relationships into sections in declaration order, defaulting to `"Related"`. */
export const groupRelationships = (scopes, defaultGroup = "Related") => groupInSections(scopes, ({ spec }) => spec.group ?? defaultGroup).map(([title, members]) => ({ title, scopes: members }));
/** Groups page panels into sections in declaration order, defaulting to `"Insights"`. */
export const groupPanels = (panels, defaultGroup = "Insights") => groupInSections(panels, ({ group }) => group ?? defaultGroup).map(([title, members]) => ({ title, panels: members }));
const entityColumns = [
    ["entityType", "entityId"],
    ["fromType", "fromId"],
    ["toType", "toId"],
];
const matchesCriterion = (record, key, expected) => {
    if (expected === undefined)
        return false;
    if (key === "where" && isPlainObject(expected)) {
        return matchesCriteriaObject(record, expected);
    }
    if (key in record) {
        const actual = record[key];
        if (Array.isArray(expected)) {
            if (Array.isArray(actual)) {
                return actual.some((item) => expected.includes(item));
            }
            return expected.includes(actual);
        }
        return actual === expected;
    }
    if (key.endsWith("Ids") && Array.isArray(expected)) {
        const singular = key.slice(0, -1);
        if (singular in record) {
            return expected.includes(record[singular]);
        }
    }
    return false;
};
const matchesCriteriaObject = (record, where) => {
    const { entityType, entityId, ...rest } = where;
    const hasEntityType = "entityType" in where;
    const hasEntityId = "entityId" in where;
    if (hasEntityType || hasEntityId) {
        if (typeof entityType !== "string" || typeof entityId !== "string") {
            // Allow array/scalar checks on `entityType` / `entityId` directly if present on the row,
            // while failing closed when either key is explicitly `undefined`.
            if (hasEntityType &&
                !matchesCriterion(record, "entityType", entityType)) {
                return false;
            }
            if (hasEntityId && !matchesCriterion(record, "entityId", entityId)) {
                return false;
            }
        }
        else {
            const matchedEntity = entityColumns.some(([typeKey, idKey]) => record[typeKey] === entityType && record[idKey] === entityId);
            if (!matchedEntity)
                return false;
        }
    }
    return Object.entries(rest).every(([key, expected]) => matchesCriterion(record, key, expected));
};
/**
 * Checks whether `row` belongs to a relationship's `where` scope.
 * Uses `child.inScope(row, where)` when declared; otherwise matches known filter
 * columns and fails closed on unknown or uncheckable criteria.
 */
export const isInScope = (child, where, row) => {
    if (child.inScope)
        return child.inScope(row, where);
    return matchesCriteriaObject(row, where);
};
