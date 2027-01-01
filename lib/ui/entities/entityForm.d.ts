import { type EntitySource } from "./core/index.js";
import type { BoundEntityUi, EntityFormProps, EntityUiConfig } from "./types.js";
export type EntityFormRuntime<Viewer, Ref extends string> = {
    readonly entry: BoundEntityUi<Viewer, Ref, any, any, any, any>;
    readonly resolveEntity: (ref: Ref) => BoundEntityUi<Viewer, Ref, any, any, any, any> | undefined;
    readonly resolveSource: (ref: Ref) => EntitySource<any, any, any>;
    readonly config: EntityUiConfig<Viewer, Ref>;
};
export declare const GeneratedEntityForm: <Viewer, Ref extends string>({ props, runtime, }: {
    props: EntityFormProps<Ref>;
    runtime: EntityFormRuntime<Viewer, Ref>;
}) => import("react").JSX.Element;
