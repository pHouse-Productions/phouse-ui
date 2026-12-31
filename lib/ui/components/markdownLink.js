"use client";
import { Platform } from "react-native";
import { toAsciiHost } from "./hostName.js";
export const isMailLink = (href) => /^mailto:/i.test(href);
/**
 * Shows characters that are invisible or turn text around as codes such as `%E2%80%AE`.
 * With them, an address could look like another one.
 */
export const revealHidden = (text) => text.replace(/[\u0000-\u0020\u007f-\u00a0\u00ad\u061c\u115f\u1160\u180e\u2000-\u200f\u2028-\u202f\u205f-\u206f\u3000\u3164\ufeff\uffa0\ufff9-\ufffb]/g, encodeURIComponent);
const decode = (text) => {
    try {
        return decodeURIComponent(text);
    }
    catch {
        return text;
    }
};
/** Keeps the name before the `@`, and writes the domain the way a browser would. */
const revealRecipient = (address) => {
    const at = Math.max(address.lastIndexOf("@"), address.lastIndexOf("\uff20"));
    return revealHidden(at < 0
        ? address
        : `${address.slice(0, at)}@${toAsciiHost(address.slice(at + 1))}`);
};
/** Everyone the email would go to, also those named after the question mark. */
const getRecipients = (href) => {
    const [address = ""] = href.slice("mailto:".length).split("#");
    const [path = "", query = ""] = address.split(/\?(.*)/s);
    const more = query.split("&").map((part) => {
        const [name = "", value = ""] = part.split(/=(.*)/s);
        return /^(?:to|cc|bcc)$/i.test(decode(name)) ? value : "";
    });
    return [path, ...more]
        .flatMap((addresses) => decode(addresses).split(/[,;]/))
        .map((recipient) => recipient.trim())
        .filter((recipient) => recipient !== "")
        .map(revealRecipient)
        .join(", ");
};
/** For when there is no `URL` that can read a host. A browser takes `\` for `/`. */
const readHost = (href) => {
    const authority = /^https?:[/\\]*([^/\\?#]*)/i.exec(href)?.[1] ?? "";
    // The plain `@` counts first, as in a browser. Then wide separators and codes, which
    // some phones may take for real ones: the host ends there.
    const typed = decode(authority.slice(authority.lastIndexOf("@") + 1));
    const [wide = ""] = typed.normalize("NFKC").split(/[/\\?#]/);
    const host = wide.slice(wide.lastIndexOf("@") + 1);
    return revealHidden(toAsciiHost(host.replace(/:\d*$/, "")));
};
/**
 * The website an address really goes to, or who an email goes to. In
 * `https://bank.com@evil.example` that is `evil.example`. Never empty.
 */
export const getLinkHost = (href) => {
    if (isMailLink(href))
        return getRecipients(href) || "Email";
    if (Platform.OS === "web") {
        try {
            // The browser's own answer. It also spells out look-alike letters.
            return new URL(href).hostname;
        }
        catch {
            // Not an address a browser can open. Show what it says.
        }
    }
    return readHost(href) || revealHidden(href);
};
