import type { EntityUi, EntityUiConfig } from "./types.js";
/**
 * Generates typed `List`, `Detail`, `Form`, `Hub`, `RelatedPage`, `RecordLink`,
 * `menu`, `commands`, and the underlying `phouse-ui/records` `engine` from
 * registered entity definitions, UI bindings, and plain navigation nodes.
 */
export declare const createEntityUi: <Viewer, Ref extends string>(config: EntityUiConfig<Viewer, Ref>) => EntityUi<Viewer, Ref>;
