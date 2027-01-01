import Pencil from "lucide-react-native/icons/pencil";
import Trash2 from "lucide-react-native/icons/trash-2";
import { useState, type ComponentType, type ReactNode } from "react";
import { View } from "react-native";
import { Badge } from "../components/Badge";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { Dialog } from "../components/Dialog";
import { MarkdownView } from "../components/MarkdownView";
import { placeRecordActions } from "../components/recordActionModel";
import {
  RecordDetailView,
  type DetailAction,
  type DetailBadge,
  type DetailMetadata,
} from "../components/RecordDetailView";
import { ResponsiveGrid } from "../components/ResponsiveGrid";
import { Text } from "../components/Text";
import type { RecordEngine, RelationshipListProps } from "../records";
import { createThemedStyles } from "../theme/ThemeProvider";
import { getDensityScale } from "../tokens/density";
import {
  EMPTY_VALUE,
  capitalize,
  defaultAudienceMatcher,
  formatEntityValue,
  getEntityKey,
  getEnumTone,
  isFieldVisibleToViewer,
  isRowReadableByViewer,
  readEntityValue,
  resolveFieldMeta,
  type EntityFormat,
  type EntitySource,
} from "./core";
import type {
  BoundEntityUi,
  EntityDetailProps,
  EntityFieldBinding,
  EntityFormProps,
  EntityRecordLinkProps,
  EntityUiConfig,
} from "./types";

export type EntityDetailRuntime<Viewer, Ref extends string> = {
  readonly entry: BoundEntityUi<Viewer, Ref, any, any, any, any>;
  readonly resolveSource: (ref: Ref) => EntitySource<any, any, any>;
  readonly isTargetInAudience: (
    ref: Ref,
    viewer: Viewer | undefined,
  ) => boolean;
  readonly isRefLabelAllowed: (ref: Ref, viewer: Viewer | undefined) => boolean;
  readonly Form: ComponentType<EntityFormProps<Ref>>;
  readonly Hub: ComponentType<RelationshipListProps<Ref>>;
  readonly RecordLink: ComponentType<EntityRecordLinkProps<Ref>>;
  readonly engine: RecordEngine<Ref>;
  readonly config: EntityUiConfig<Viewer, Ref>;
};

const resolveDetailBinding = <Viewer,>(
  entry: BoundEntityUi<Viewer, any, any, any, any, any>,
  key: string,
  format: EntityFormat | undefined,
): EntityFieldBinding<any, Viewer> | undefined => {
  const direct = entry.bindings.fields?.[key];
  if (direct) return direct;
  if (format?.as === "custom") {
    return entry.bindings.customFormats?.[format.id];
  }
  return undefined;
};

const RefValueLink = <Viewer, Ref extends string>({
  to,
  id,
  empty,
  RecordLink,
  batchLabel,
  useRefLabel,
}: {
  to: Ref;
  id: string;
  empty?: string;
  RecordLink: ComponentType<EntityRecordLinkProps<Ref>>;
  batchLabel?: string;
  useRefLabel?: EntityUiConfig<Viewer, Ref>["useRefLabel"];
}) => {
  const hookLabel = useRefLabel?.(to, id || undefined);
  const resolved = batchLabel ?? hookLabel;
  if (!id) return <Text>{empty ?? EMPTY_VALUE}</Text>;
  return (
    <RecordLink to={to} id={id} testID={`detail-ref-${to}-${id}`}>
      {resolved ?? id}
    </RecordLink>
  );
};

const DetailBreadcrumbsBridge = <Ref extends string>({
  of,
  row,
  engine,
  children,
}: {
  of: Ref;
  row: { id: string } | undefined;
  engine: RecordEngine<Ref>;
  children: (
    breadcrumbs: ReturnType<RecordEngine<Ref>["useBreadcrumbs"]>,
  ) => ReactNode;
}) => {
  const result = engine.useBreadcrumbs(of, row);
  return <>{children(result)}</>;
};

export const GeneratedEntityDetail = <Viewer, Ref extends string>({
  props,
  runtime,
}: {
  props: EntityDetailProps<Ref>;
  runtime: EntityDetailRuntime<Viewer, Ref>;
}) => {
  const styles = useStyles();
  const {
    entry,
    resolveSource,
    isTargetInAudience,
    isRefLabelAllowed,
    Form,
    Hub,
    RecordLink,
    engine,
    config,
  } = runtime;
  const { entity, bindings } = entry;
  const viewer = config.useViewer();
  const matchesAudience = config.matchesAudience ?? defaultAudienceMatcher;
  const source = bindings.source ?? resolveSource(props.of);

  const rowState = source.useRow(props.id);
  const row = rowState.data;
  const readable = Boolean(
    row && isRowReadableByViewer(entity, viewer, row, matchesAudience),
  );
  const visibleRow = readable && row ? row : null;

  const batchRefResolver = config.useRefLabels
    ? config.useRefLabels({
        ref: props.of,
        rows: visibleRow ? [visibleRow] : [],
      })
    : undefined;

  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const renderMetadataItem = (
    key: string,
    targetRow: Record<string, unknown>,
  ): DetailMetadata | null => {
    const meta = resolveFieldMeta(entity, key);
    if (!isFieldVisibleToViewer(meta.hint, viewer, targetRow)) return null;
    const raw = readEntityValue(entity, targetRow, key);
    const binding = resolveDetailBinding(entry, key, meta.format);

    if (binding?.detail) {
      const DetailCell = binding.detail;
      return {
        label: meta.label,
        name: key,
        fullWidth: meta.hint?.width === "full" || undefined,
        value: <DetailCell row={targetRow} value={raw} viewer={viewer} />,
      };
    }

    if (meta.format?.as === "ref") {
      const targetRef = meta.format.to as Ref;
      if (!isRefLabelAllowed(targetRef, viewer)) {
        return {
          label: meta.label,
          name: key,
          value: meta.format.empty ?? EMPTY_VALUE,
        };
      }
      const refId =
        raw === null || raw === undefined || raw === "" ? "" : String(raw);
      return {
        label: meta.label,
        name: key,
        value: refId ? (
          <RefValueLink
            to={targetRef}
            id={refId}
            empty={meta.format.empty}
            RecordLink={RecordLink}
            batchLabel={batchRefResolver?.(targetRef, refId)}
            useRefLabel={config.useRefLabel}
          />
        ) : (
          (meta.format.empty ?? EMPTY_VALUE)
        ),
      };
    }

    if (meta.format?.as === "markdown") {
      return {
        label: meta.label,
        name: key,
        format: "markdown",
        fullWidth: true,
        value: typeof raw === "string" ? raw : "",
      };
    }

    if (meta.format?.as === "enum" && meta.format.tones) {
      if (raw === null || raw === undefined || raw === "") {
        return { label: meta.label, name: key, value: EMPTY_VALUE };
      }
      const label = formatEntityValue(raw, meta.format, targetRow);
      const tone = getEnumTone(raw, meta.format) ?? "neutral";
      return {
        label: meta.label,
        name: key,
        value: <Badge tone={tone}>{label}</Badge>,
      };
    }

    return {
      label: meta.label,
      name: key,
      fullWidth:
        meta.hint?.width === "full" ||
        meta.format?.as === "multiline" ||
        undefined,
      value: formatEntityValue(raw, meta.format, targetRow),
    };
  };

  const renderContent = (
    crumbs?: ReturnType<RecordEngine<Ref>["useBreadcrumbs"]>,
  ) => {
    const title = visibleRow ? entity.heading(visibleRow) : "";
    const detailSpec = entity.ui.detail;

    const subtitle =
      visibleRow && detailSpec?.subtitle
        ? (() => {
            const meta = resolveFieldMeta(entity, detailSpec.subtitle);
            if (!isFieldVisibleToViewer(meta.hint, viewer, visibleRow)) {
              return undefined;
            }
            const raw = readEntityValue(
              entity,
              visibleRow,
              detailSpec.subtitle,
            );
            const formatted = formatEntityValue(raw, meta.format, visibleRow);
            return formatted === EMPTY_VALUE ? undefined : formatted;
          })()
        : undefined;

    const badge: DetailBadge | undefined =
      visibleRow && detailSpec?.badge
        ? (() => {
            const meta = resolveFieldMeta(entity, detailSpec.badge);
            if (!isFieldVisibleToViewer(meta.hint, viewer, visibleRow)) {
              return undefined;
            }
            const raw = readEntityValue(entity, visibleRow, detailSpec.badge);
            if (raw === null || raw === undefined || raw === "") {
              return undefined;
            }
            if (meta.format?.as === "boolean") {
              return raw === true
                ? { label: meta.label, tone: "accent" }
                : undefined;
            }
            return {
              label: formatEntityValue(raw, meta.format, visibleRow),
              tone: getEnumTone(raw, meta.format) ?? "neutral",
            };
          })()
        : undefined;

    const rawSections = detailSpec?.sections ?? [
      { fields: Object.keys(entity.ui.fields) },
    ];
    const resolvedSections = visibleRow
      ? rawSections
          .map((section) => ({
            title: section.title,
            items: section.fields
              .map((key) => renderMetadataItem(key, visibleRow))
              .filter((item): item is DetailMetadata => item !== null),
          }))
          .filter((section) => section.items.length > 0)
      : [];

    const firstUntitled =
      resolvedSections[0] && !resolvedSections[0].title
        ? resolvedSections[0].items
        : [];
    const extraSections =
      resolvedSections[0] && !resolvedSections[0].title
        ? resolvedSections.slice(1)
        : resolvedSections;

    const inlinePanels = visibleRow
      ? (bindings.panels ?? []).filter(
          (panel) =>
            (panel.placement ?? "inline") === "inline" &&
            (!panel.visible || panel.visible(visibleRow, viewer)),
        )
      : [];

    // Only draw the Hub divider/section when at least one relationship or page panel is visible.
    const hasVisibleRelationships = Boolean(
      visibleRow &&
      (entity.relationships ?? []).some((rel) => {
        if (!isTargetInAudience(rel.to as Ref, viewer)) return false;
        if (rel.visible) {
          return viewer !== undefined ? rel.visible(viewer, visibleRow) : false;
        }
        return true;
      }),
    );
    const hasVisiblePagePanels = Boolean(
      visibleRow &&
      (bindings.panels ?? []).some(
        (panel) =>
          panel.placement === "page" &&
          (!panel.visible || panel.visible(visibleRow, viewer)),
      ),
    );
    const hasHubContent =
      !props.hideHub && (hasVisibleRelationships || hasVisiblePagePanels);

    const canEdit = Boolean(
      visibleRow &&
      viewer &&
      entity.access.update(viewer, visibleRow) &&
      (entity.ui.form || props.onEdit),
    );
    const canRemove = Boolean(
      visibleRow && viewer && entity.access.remove(viewer, visibleRow),
    );

    const customActions = visibleRow
      ? (bindings.actions?.({ row: visibleRow, viewer }) ?? [])
      : [];
    const placed = placeRecordActions(customActions);
    const toDetailAction = (
      action: (typeof customActions)[number],
    ): DetailAction => ({
      label: action.label,
      "aria-label": action.accessibilityLabel,
      description: action.unavailable ?? action.description,
      icon: action.icon,
      destructive: action.tone === "danger",
      variant:
        action.tone === "primary"
          ? "primary"
          : action.tone === "danger"
            ? "danger"
            : undefined,
      disabled: Boolean(action.unavailable),
      testID: action.testID,
      onPress: () => void action.run(),
    });

    const primaryAction: DetailAction | undefined = placed.bar.find(
      (action) => action.tone === "primary",
    )
      ? toDetailAction(placed.bar.find((action) => action.tone === "primary")!)
      : canEdit
        ? {
            label: "Edit",
            icon: Pencil,
            testID: `entity-edit-${props.of}`,
            onPress: () => {
              if (props.onEdit && visibleRow) props.onEdit(visibleRow);
              else setEditOpen(true);
            },
          }
        : undefined;

    const secondaryActions: DetailAction[] = [
      ...placed.bar
        .filter((action) => action.tone !== "primary")
        .map(toDetailAction),
      ...placed.footer.map(toDetailAction),
      ...(placed.bar.some((action) => action.tone === "primary") && canEdit
        ? [
            {
              label: "Edit",
              icon: Pencil,
              testID: `entity-edit-${props.of}`,
              onPress: () => {
                if (props.onEdit && visibleRow) props.onEdit(visibleRow);
                else setEditOpen(true);
              },
            },
          ]
        : []),
    ];

    const overflowActions: DetailAction[] = [
      ...placed.menu.map(toDetailAction),
      ...(canRemove
        ? [
            {
              label: "Delete",
              icon: Trash2,
              destructive: true,
              testID: `entity-delete-${props.of}`,
              onPress: () => setDeleteOpen(true),
            },
          ]
        : []),
    ];

    const confirmDelete = async () => {
      if (!visibleRow) return;
      const removeFn = bindings.remove ?? source.mutate.remove;
      await removeFn([getEntityKey(entity, visibleRow)]);
      setDeleteOpen(false);
      if (props.onDeleted) props.onDeleted();
      else config.router.replace(entity.path);
    };

    const rawError =
      rowState.error instanceof Error
        ? rowState.error.message
        : typeof rowState.error === "string"
          ? rowState.error
          : undefined;

    // A hidden record always appears missing (never leaks errors).
    // A failed initial load with no row shows the error banner + Retry instead of "Record not found".
    const isHiddenRow = Boolean(row && !readable);
    const effectiveError = isHiddenRow ? undefined : rawError;
    const isMissing =
      isHiddenRow || (!rowState.loading && !visibleRow && !effectiveError);

    return (
      <View style={styles.screen} testID={`entity-detail-${props.of}`}>
        <RecordDetailView
          title={title}
          subtitle={subtitle}
          badge={badge}
          breadcrumbs={crumbs?.crumbs}
          primaryAction={primaryAction}
          secondaryActions={secondaryActions}
          overflowActions={overflowActions}
          onBack={props.onBack}
          onClose={props.onClose}
          metadata={firstUntitled}
          schema={entity.schemas.row}
          loading={rowState.loading && !visibleRow}
          missing={isMissing}
          error={effectiveError}
          onRetry={rowState.refetch}
        >
          {extraSections.map((section, index) => (
            <View
              key={`${section.title ?? "section"}-${index}`}
              style={styles.section}
              testID={`detail-section-${index}`}
            >
              {section.title && (
                <Text variant="label" style={styles.sectionTitle}>
                  {section.title}
                </Text>
              )}
              <ResponsiveGrid
                columns={{ sm: 2, md: 3, lg: 4 }}
                measure="container"
              >
                {section.items.map((item) => (
                  <View key={item.label} style={styles.fact}>
                    <Text variant="caption" tone="subtle">
                      {item.label}
                    </Text>
                    {item.format === "markdown" &&
                    typeof item.value === "string" ? (
                      item.value.trim() !== "" ? (
                        <MarkdownView value={item.value} />
                      ) : (
                        <Text>{EMPTY_VALUE}</Text>
                      )
                    ) : typeof item.value === "string" ||
                      typeof item.value === "number" ? (
                      <Text>{item.value}</Text>
                    ) : (
                      item.value
                    )}
                  </View>
                ))}
              </ResponsiveGrid>
            </View>
          ))}

          {visibleRow &&
            inlinePanels.map((panel) => {
              const PanelComponent = panel.Component;
              return (
                <View
                  key={panel.key}
                  style={styles.section}
                  testID={`detail-panel-${panel.key}`}
                >
                  <Text variant="label" style={styles.sectionTitle}>
                    {panel.title}
                  </Text>
                  <PanelComponent row={visibleRow} viewer={viewer} />
                </View>
              );
            })}

          {hasHubContent && visibleRow && (
            <View style={styles.section} testID={`detail-hub-${props.of}`}>
              <Hub
                from={props.of}
                row={{ ...visibleRow, id: getEntityKey(entity, visibleRow) }}
              />
            </View>
          )}
        </RecordDetailView>

        {entity.ui.form && visibleRow && (
          <Dialog
            visible={editOpen}
            onClose={() => setEditOpen(false)}
            title={capitalize(`edit ${entity.noun.singular}`)}
            size="md"
          >
            <Form
              of={props.of}
              mode="edit"
              row={visibleRow}
              onSaved={() => setEditOpen(false)}
              onCancel={() => setEditOpen(false)}
            />
          </Dialog>
        )}

        <ConfirmDialog
          visible={deleteOpen}
          onClose={() => setDeleteOpen(false)}
          onConfirm={confirmDelete}
          formatError={config.formatError}
          variant="destructive"
          title={`Delete ${entity.noun.singular}?`}
          description={entity.ui.copy?.deleteWarning}
          confirmLabel="Delete"
        />
      </View>
    );
  };

  if (props.hideBreadcrumbs) return renderContent(undefined);

  return (
    <DetailBreadcrumbsBridge
      of={props.of}
      row={
        visibleRow
          ? { ...visibleRow, id: getEntityKey(entity, visibleRow) }
          : undefined
      }
      engine={engine}
    >
      {(crumbs) => renderContent(crumbs)}
    </DetailBreadcrumbsBridge>
  );
};

const useStyles = createThemedStyles(
  ({ borders, colors, density, spacing }) => {
    const { space } = getDensityScale(density);
    return {
      screen: { flex: 1, minWidth: 0 },
      section: {
        borderTopColor: colors.border,
        borderTopWidth: borders.width,
        gap: space(spacing.md),
        paddingTop: space(spacing.lg),
      },
      sectionTitle: { color: colors.text, fontWeight: "600" },
      fact: { gap: spacing.xxs },
    };
  },
);
