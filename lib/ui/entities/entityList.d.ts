import { type ComponentType } from "react";
import { type EntitySource } from "./core/index.js";
import type { BoundEntityUi, EntityFormProps, EntityListProps, EntityUiConfig } from "./types.js";
export type EntityListRuntime<Viewer, Ref extends string> = {
    readonly entry: BoundEntityUi<Viewer, Ref, any, any, any, any>;
    readonly resolveSource: (ref: Ref) => EntitySource<any, any, any>;
    readonly isTargetInAudience: (ref: Ref, viewer: Viewer | undefined) => boolean;
    readonly isRefLabelAllowed: (ref: Ref, viewer: Viewer | undefined) => boolean;
    readonly Form: ComponentType<EntityFormProps<Ref>>;
    readonly config: EntityUiConfig<Viewer, Ref>;
};
export declare const GeneratedEntityList: <Viewer, Ref extends string>({ props, runtime, }: {
    props: EntityListProps<Ref>;
    runtime: EntityListRuntime<Viewer, Ref>;
}) => import("react").JSX.Element;
