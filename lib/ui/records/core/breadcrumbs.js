import { isInScope, recordHref, relationshipHref, relationshipScope, relationshipSlug, } from "./relationships.js";
/** Maximum number of parent levels walked upward when assembling breadcrumbs. */
export const MAX_BREADCRUMB_PARENTS = 3;
const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
/** Formats a parent relationship link for `?via=<route>.<id>.<rel>`. */
export const formatVia = (node, id, rel) => {
    const route = node.path.replace(/^\/+/, "");
    const encodedId = encodeURIComponent(id).replace(/\./g, "%2E");
    return `${route}.${encodedId}.${relationshipSlug(rel)}`;
};
/**
 * Parses `?via=<route>.<id>.<rel>`.
 * Rejects malformed tokens, unknown routes, invalid slugs, and IDs rejected by `isValidId`.
 */
export const parseVia = (via, { refOfPath, isValidId }) => {
    if (typeof via !== "string" || !via)
        return undefined;
    const parts = via.split(".");
    if (parts.length !== 3)
        return undefined;
    const [route, rawId, rel] = parts;
    if (!route || !rawId || !rel || !slugPattern.test(rel))
        return undefined;
    let id;
    try {
        id = decodeURIComponent(rawId);
    }
    catch {
        return undefined;
    }
    if (!id)
        return undefined;
    const ref = refOfPath(`/${route}`);
    if (!ref || !isValidId(ref, id))
        return undefined;
    return { ref, id, rel };
};
/**
 * Builds the breadcrumb trail above a record or one of its child pages.
 * - Walks up to `MAX_BREADCRUMB_PARENTS` (3) parents.
 * - Guards against cycles (self-links or loops).
 * - Ignores stale, forged, hidden, or out-of-scope `via` links.
 * - Preserves attached properties/methods from `lookup` when resolving headings and scopes.
 * - Supports optional `trimTrail` app customization.
 */
export const buildBreadcrumbs = ({ node, row, includeSelf = false, via, query = "", viewer, lookup, nodeOf, find, trimTrail, }) => {
    const named = Object.assign(((ref, id, ...extra) => lookup(ref, id, ...extra) ??
        find(ref, id) ??
        undefined), lookup);
    const visited = new Set();
    if (row)
        visited.add(`${node.ref}:${row.id}`);
    const steps = row && includeSelf
        ? [{ label: node.heading(row, named), href: recordHref(node, row.id) }]
        : [];
    let missing;
    let link = row ? node.parent?.(row) : undefined;
    if (row && via && !visited.has(`${via.ref}:${via.id}`)) {
        const viaParent = find(via.ref, via.id);
        if (viaParent === undefined) {
            const fallback = [
                { label: node.title, href: `${node.path}${query}` },
            ];
            return {
                crumbs: trimTrail ? trimTrail(fallback, viewer) : fallback,
                missing: via,
            };
        }
        const viaNode = nodeOf(via.ref);
        const viaScope = viaParent && viaNode
            ? relationshipScope(viaNode, via.rel, viaParent, viewer, nodeOf, named)
            : undefined;
        if (viaScope &&
            viaScope.child.ref === node.ref &&
            isInScope(viaScope.child, viaScope.where, row)) {
            link = via;
        }
    }
    let top = node;
    for (let depth = 0; link && depth < MAX_BREADCRUMB_PARENTS; depth++) {
        const linkKey = `${link.ref}:${link.id}`;
        if (visited.has(linkKey))
            break;
        const parent = find(link.ref, link.id);
        if (!parent) {
            if (parent === undefined)
                missing = link;
            break;
        }
        const parentNode = nodeOf(link.ref);
        if (!parentNode)
            break;
        if (parentNode.visible && !parentNode.visible(parent, viewer))
            break;
        visited.add(linkKey);
        if (steps.length === 0) {
            const scope = relationshipScope(parentNode, link.rel, parent, viewer, nodeOf, named);
            steps.push(scope
                ? {
                    label: scope.spec.title,
                    href: `${relationshipHref(parentNode, parent.id, link.rel)}${query}`,
                }
                : { label: node.title, href: `${node.path}${query}` });
        }
        steps.unshift({
            label: parentNode.heading(parent, named),
            href: recordHref(parentNode, parent.id),
        });
        top = parentNode;
        link = parentNode.parent?.(parent);
    }
    const rawCrumbs = steps.length === 0
        ? [{ label: node.title, href: `${node.path}${query}` }]
        : [{ label: top.title, href: top.path }, ...steps];
    return {
        crumbs: trimTrail ? trimTrail(rawCrumbs, viewer) : rawCrumbs,
        missing,
    };
};
const crumbWidth = ({ label }) => label.length * 6.5 + 20;
/** Collapses middle crumbs (nearest the top first) until the trail fits `width`. First and last always stay. */
export const fitBreadcrumbs = (crumbs, width) => {
    const fits = (steps) => steps.reduce((sum, crumb) => sum + crumbWidth(crumb), 0) <= width;
    if (crumbs.length < 3 || fits(crumbs))
        return [...crumbs];
    for (let from = 2; from < crumbs.length - 1; from++) {
        const shorter = [
            crumbs[0],
            { label: "…" },
            ...crumbs.slice(from),
        ];
        if (fits(shorter))
            return shorter;
    }
    return [crumbs[0], { label: "…" }, crumbs[crumbs.length - 1]];
};
