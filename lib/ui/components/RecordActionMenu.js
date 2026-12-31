"use client";
import { jsx as _jsx } from "react/jsx-runtime";
import { ActionMenu } from "./ActionMenu.js";
import { toRecordMenuItem } from "./recordActionModel.js";
/** A record's other actions behind a "More" button. Draws nothing without any. */
export const RecordActionMenu = ({ actions, run, pendingId, busy = false, ...menu }) => (_jsx(ActionMenu, { ...menu, actions: actions.map((action) => toRecordMenuItem(action, run, busy || pendingId !== undefined)) }));
