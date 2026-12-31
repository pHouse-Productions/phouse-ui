"use client";
import { jsx as _jsx, Fragment as _Fragment, jsxs as _jsxs } from "react/jsx-runtime";
import { useRecordActions, } from "../hooks/useRecordActions.js";
import { RecordActionBar } from "./RecordActionBar.js";
import { toRecordMenuItem } from "./recordActionModel.js";
import { RecordDetailView, } from "./RecordDetailView.js";
import { RecordSaveBar } from "./RecordSaveBar.js";
/**
 * A `RecordDetailView` whose buttons come from one list of actions. `onBack` and
 * `onClose` run right away, so guard them where you guard your screen or panel.
 */
export const RecordShell = ({ actions, dirty = false, busy = false, dirtyMessage, confirmDiscard, onActionError, limits, save, children, ...view }) => {
    const { footer, bar, menu, run, pendingId, discardDialog } = useRecordActions({
        actions,
        dirty,
        busy,
        dirtyMessage,
        confirmDiscard,
        onError: onActionError,
        limits,
    });
    const shared = { run, pendingId, busy };
    const saveBar = dirty && save && (_jsx(RecordSaveBar, { ...save, dirty: true, busy: busy, disabled: pendingId !== undefined }));
    return (_jsxs(_Fragment, { children: [_jsx(RecordDetailView, { ...view, overflowActions: menu.map((action) => toRecordMenuItem(action, run, busy || pendingId !== undefined)), footer: saveBar ||
                    (footer.length > 0 && (_jsx(RecordActionBar, { placement: "footer", actions: footer, ...shared }))), children: (bar.length > 0 || Boolean(children)) && (_jsxs(_Fragment, { children: [bar.length > 0 && (_jsx(RecordActionBar, { placement: "bar", actions: bar, ...shared })), children] })) }), discardDialog] }));
};
