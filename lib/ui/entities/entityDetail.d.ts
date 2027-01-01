import { type ComponentType } from "react";
import type { RecordEngine, RelationshipListProps } from "../records/index.js";
import { type EntitySource } from "./core/index.js";
import type { BoundEntityUi, EntityDetailProps, EntityFormProps, EntityRecordLinkProps, EntityUiConfig } from "./types.js";
export type EntityDetailRuntime<Viewer, Ref extends string> = {
    readonly entry: BoundEntityUi<Viewer, Ref, any, any, any, any>;
    readonly resolveSource: (ref: Ref) => EntitySource<any, any, any>;
    readonly isTargetInAudience: (ref: Ref, viewer: Viewer | undefined) => boolean;
    readonly isRefLabelAllowed: (ref: Ref, viewer: Viewer | undefined) => boolean;
    readonly Form: ComponentType<EntityFormProps<Ref>>;
    readonly Hub: ComponentType<RelationshipListProps<Ref>>;
    readonly RecordLink: ComponentType<EntityRecordLinkProps<Ref>>;
    readonly engine: RecordEngine<Ref>;
    readonly config: EntityUiConfig<Viewer, Ref>;
};
export declare const GeneratedEntityDetail: <Viewer, Ref extends string>({ props, runtime, }: {
    props: EntityDetailProps<Ref>;
    runtime: EntityDetailRuntime<Viewer, Ref>;
}) => import("react").JSX.Element;
