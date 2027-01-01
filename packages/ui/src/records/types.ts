import type { UseQueryOptions } from "@tanstack/react-query";
import type { Component, ComponentType, ReactNode } from "react";
import type { StyleProp, TextStyle, ViewStyle } from "react-native";
import type { Breadcrumb } from "../components/Breadcrumbs";
import type { IconComponent } from "../components/icon";
import type {
  Crumb,
  Lookup,
  Panel as CorePanel,
  RecordAdapter as CoreRecordAdapter,
  RecordNode as CoreRecordNode,
  Relationship as CoreRelationship,
  Row,
  ScopedListProps,
} from "./core";

export type RecordQueryOptions = UseQueryOptions<any, any, Row | null, any>;
export type CountQueryOptions = UseQueryOptions<any, any, number, any>;

/** Function or class component accepted by `Panel.Component`, `Relationship.View`, and `RecordAdapter.List`. */
export type RecordComponent<Props> =
  | ((props: Props) => ReactNode | Promise<ReactNode>)
  | (new (props: Props, context?: any) => Component<any, any, any>);

export type Panel<
  R extends Row = Row,
  Viewer = unknown,
  Ref extends string = string,
  L extends Lookup<Ref> = Lookup<Ref>,
> = CorePanel<
  R,
  Viewer,
  Ref,
  L,
  IconComponent,
  RecordComponent<{ row: R; viewer: Viewer | undefined; lookup: L }>
>;

export type Relationship<
  R extends Row = Row,
  Viewer = unknown,
  Ref extends string = string,
  L extends Lookup<Ref> = Lookup<Ref>,
> = CoreRelationship<
  R,
  Viewer,
  Ref,
  L,
  IconComponent,
  RecordComponent<ScopedListProps<R>>
>;

export type RecordNode<
  R extends Row = Row,
  Viewer = unknown,
  Ref extends string = string,
  L extends Lookup<Ref> = Lookup<Ref>,
> = CoreRecordNode<
  R,
  Viewer,
  Ref,
  L,
  IconComponent,
  RecordComponent<ScopedListProps<R>>,
  RecordComponent<{ row: R; viewer: Viewer | undefined; lookup: L }>
>;

export type RecordAdapter<
  Viewer,
  Ref extends string,
  L extends Lookup<Ref> = Lookup<Ref>,
> = CoreRecordAdapter<
  Viewer,
  Ref,
  L,
  RecordQueryOptions,
  CountQueryOptions,
  RecordComponent<ScopedListProps<Row> & { ref_: Ref }>,
  IconComponent,
  RecordComponent<ScopedListProps<any>>,
  RecordComponent<{ row: any; viewer: Viewer | undefined; lookup: L }>
>;

export type RelationshipListProps<Ref extends string> = {
  from: Ref;
  row: Row;
};

export type RelationshipPageProps<Ref extends string> = {
  from: Ref;
  id: string;
  rel: string;
};

export type RecordLinkProps<Ref extends string> = {
  to: Ref;
  id: string;
  /** Optional `via` token appended as `?via=...` for breadcrumb provenance. */
  via?: string;
  children: ReactNode;
  "aria-label"?: string;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
  testID?: string;
};

export type UseBreadcrumbsOptions = {
  /** Include the record itself as the final crumb (used for child pages under it). */
  includeSelf?: boolean;
};

export type UseBreadcrumbsResult = {
  crumbs: Breadcrumb[];
  parent: Required<Crumb>;
};

export type RecordEngine<Ref extends string> = {
  RelationshipList: ComponentType<RelationshipListProps<Ref>>;
  RelationshipPage: ComponentType<RelationshipPageProps<Ref>>;
  RecordLink: ComponentType<RecordLinkProps<Ref>>;
  useBreadcrumbs(
    ref: Ref,
    row: Row | undefined,
    options?: UseBreadcrumbsOptions,
  ): UseBreadcrumbsResult;
  useRelationshipCounts(
    ref: Ref,
    row: Row | undefined,
  ): ReadonlyMap<string, number>;
};
