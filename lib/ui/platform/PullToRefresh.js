"use client";
import { createContext } from "react";
/** True where a pull refreshes the page, so a list needs no button for it. */
export const PullToRefreshContext = createContext(false);
